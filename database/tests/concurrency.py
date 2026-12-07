"""Exercise transaction races using independent psql connections to a disposable database."""

import argparse
import os
import subprocess
import time
import uuid


def expect(actual, expected):
    if actual != expected:
        raise AssertionError(f"Expected {expected!r}, received {actual!r}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("database", help="Disposable database name or libpq connection string")
    parser.add_argument("--psql", default="psql", help="Path to the PostgreSQL client")
    args = parser.parse_args()

    psql = [args.psql, "-XAtq", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=verbose", "-d", args.database]
    env = {**os.environ, "PGCONNECT_TIMEOUT": "5", "PGOPTIONS": "-c statement_timeout=15000"}
    run_id = uuid.uuid4().hex

    def sql(query):
        result = subprocess.run(psql + ["-c", query], env=env, capture_output=True, text=True, timeout=20)
        if result.returncode:
            raise RuntimeError(result.stderr.strip())
        return result.stdout.strip()

    def race(first_query, second_query, first_result, second_result, *, second_error=False):
        # Hold the first mutation open so the second request must take the row-lock path.
        contender_name = f"timero-contender-{run_id}"
        with subprocess.Popen(psql, env=env, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                              stderr=subprocess.PIPE, text=True) as first:
            second = None
            try:
                first.stdin.write(f"BEGIN;\n{first_query};\n\\echo lock-held\n")
                first.stdin.flush()
                expect(first.stdout.readline().strip(), first_result)
                expect(first.stdout.readline().strip(), "lock-held")

                second = subprocess.Popen(psql + ["-c", second_query], env={**env, "PGAPPNAME": contender_name},
                                          stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
                deadline = time.monotonic() + 8
                while time.monotonic() < deadline:
                    if second.poll() is not None:
                        raise AssertionError(f"Second request exited before blocking: {second.communicate()}")
                    if sql(f"SELECT EXISTS (SELECT FROM pg_stat_activity WHERE application_name = '{contender_name}' "
                           "AND wait_event_type = 'Lock')") == "t":
                        break
                    time.sleep(0.05)
                else:
                    raise AssertionError("Second request did not block on a database lock")

                first.stdin.write("COMMIT;\n\\q\n")
                first.stdin.flush()
                _, first_stderr = first.communicate(timeout=10)
                if first.returncode:
                    raise RuntimeError(first_stderr.strip())

                stdout, stderr = second.communicate(timeout=10)
                if second_error:
                    if not second.returncode or second_result not in stderr:
                        raise AssertionError(f"Expected SQLSTATE {second_result}, received {stdout!r} {stderr!r}")
                elif second.returncode:
                    raise RuntimeError(stderr.strip())
                else:
                    expect(stdout.strip(), second_result)
            finally:
                for process in (first, second):
                    if process is not None and process.poll() is None:
                        process.kill()
                        process.communicate()

    def pending_session(case):
        member = int(sql(f"SELECT timero.sync_member('race-{run_id}-{case}', 'race-{run_id}-{case}', 'tech')"))
        session = int(sql(f"SELECT id FROM timero.start_study_session({member}, 300)"))
        sql(f"""
            UPDATE timero.study_sessions SET started_at = '2026-09-01 09:00+03',
                expected_end_at = '2026-09-01 09:05+03' WHERE id = {session};
            UPDATE timero.study_intervals SET started_at = '2026-09-01 09:00+03' WHERE session_id = {session};
        """)
        expect(sql(f"SELECT status FROM timero.current_study_session({member})"), "pending")
        return member, session

    def credited_once(member, session):
        expect(sql(f"SELECT saved_seconds, xp, coin_balance FROM timero.member_progress WHERE member_id = {member}"), "300|5|3")
        expect(sql(f"SELECT count(*), sum(amount) FROM timero.coin_movements WHERE session_id = {session}"), "1|3")
        expect(sql(f"SELECT seconds FROM timero.member_weekly_study WHERE member_id = {member}"), "300")

    member, session = pending_session("save-save")
    save = f"SELECT status, xp_awarded, coins_awarded FROM timero.save_study_session({member}, {session})"
    race(save, save, "saved|5|3", "saved|5|3")
    credited_once(member, session)
    print("Concurrent saves credit once.")

    member, session = pending_session("save-discard")
    save = f"SELECT status FROM timero.save_study_session({member}, {session})"
    discard = f"SELECT timero.discard_study_session({member}, {session})"
    race(save, discard, "saved", "f")
    credited_once(member, session)
    print("Save winning against Discard preserves the credits.")

    member, session = pending_session("discard-save")
    save = f"SELECT status FROM timero.save_study_session({member}, {session})"
    discard = f"SELECT timero.discard_study_session({member}, {session})"
    race(discard, save, "t", "P0002", second_error=True)
    expect(sql(f"SELECT saved_seconds, xp, coin_balance FROM timero.member_progress WHERE member_id = {member}"), "0|0|0")
    expect(sql(f"SELECT count(*) FROM timero.study_intervals WHERE session_id = {session}"), "0")
    print("Discard winning against Save removes the session without credit.")

    item = int(sql(f"INSERT INTO timero.catalog_items (sku, name, kind, asset_key, coin_price) "
                   f"VALUES ('race-{run_id}', 'Race fixture', 'decoration', 'tests/race', 3) RETURNING id"))
    member, session = pending_session("buy-buy")
    sql(f"SELECT status FROM timero.save_study_session({member}, {session})")
    request_id = uuid.uuid4()
    buy = f"SELECT total_price FROM timero.buy_catalog_item({member}, '{request_id}', {item}, 1)"
    race(buy, buy, "3", "3")
    expect(sql(f"SELECT coin_balance FROM timero.members WHERE id = {member}"), "0")
    expect(sql(f"SELECT count(*) FROM timero.owned_items WHERE member_id = {member}"), "1")
    expect(sql(f"SELECT count(*), sum(amount) FROM timero.coin_movements WHERE member_id = {member} AND reason = 'purchase'"), "1|-3")
    print("Concurrent retries debit once and grant one copy.")

    member, session = pending_session("buy-overspend")
    sql(f"SELECT status FROM timero.save_study_session({member}, {session})")
    first = f"SELECT total_price FROM timero.buy_catalog_item({member}, '{uuid.uuid4()}', {item}, 1)"
    second = f"SELECT total_price FROM timero.buy_catalog_item({member}, '{uuid.uuid4()}', {item}, 1)"
    race(first, second, "3", "55000", second_error=True)
    expect(sql(f"SELECT coin_balance FROM timero.members WHERE id = {member}"), "0")
    expect(sql(f"SELECT count(*) FROM timero.owned_items WHERE member_id = {member}"), "1")
    print("Competing purchases cannot overdraw the wallet.")


if __name__ == "__main__":
    main()
