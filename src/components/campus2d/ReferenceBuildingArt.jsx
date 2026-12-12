import { useId } from 'react'
import { MAX_BUILDING_FLOORS } from '../../data/worldObjects'
import { BuildingCaption } from './CampusBuildingDetails'

const atlasUrl = import.meta.env.BASE_URL + 'assets/campus-building-artwork.png'
const artworkScale = .79
const storyHeight = 16
const boundsByType = {
  tech: [477, 176, 176, 126],
  library: [700, 76, 175, 179],
  observatory: [923, 163, 175, 128],
  'coding-lab': [373, 289, 197, 127],
  media: [997, 288, 209, 129],
  pr: [420, 511, 190, 143],
  cm: [974, 532, 196, 122],
  cafe: [187, 396, 170, 132],
  lounge: [1208, 400, 202, 128],
  greenhouse: [517, 679, 189, 122],
  shop: [705, 699, 179, 121],
  recreation: [877, 676, 183, 125],
}

// Each illustration has its own silhouette, ground anchor and façade seam.
// Only the selected outline is visible. The sky, paths and other objects stay in the map renderer.
const artwork = {
  tech: {
    anchor: [570, 297],
    seam: [[497, 235], [551, 254], [624, 235]],
    outline: 'M478 281 481 264 486 251 493 249 493 204 527 194 527 188 568 177 601 189 633 200 633 211 629 217 629 244 636 247 641 253 643 264 651 272 651 282 625 294 593 300 548 300 521 296 496 292Z',
  },
  library: {
    anchor: [791, 251],
    seam: [[722, 181], [786, 197], [857, 181]],
    outline: 'M701 238Q706 226 718 225L719 170 734 156 744 151 741 139Q743 121 762 110L784 104 787 91 790 86 790 77 794 77 794 88 798 95 799 104Q827 108 838 130L841 146 850 153 866 167 865 225 871 230 873 242 851 249 820 253 757 253 726 249Z',
  },
  observatory: {
    anchor: [1009, 287],
    seam: [[944, 225], [1002, 238], [1069, 226]],
    outline: 'M924 273Q927 260 936 254L940 230 950 222 957 217 958 204 964 190 961 174 964 166 975 164 996 172 1002 168 1018 167Q1045 170 1053 191L1055 212 1067 217 1077 228 1078 245 1085 254 1096 263 1096 274Q1068 286 1030 289L984 289 951 286Z',
  },
  'coding-lab': {
    anchor: [475, 412],
    seam: [[391, 351], [438, 368], [532, 347]],
    outline: 'M374 397 378 379 388 368 390 344 414 334 411 325 426 308 448 294 477 290 491 296 500 292 511 297 514 305 526 311 533 319 535 366 541 371 546 384 565 388 569 399 552 407 521 413 474 414 429 413 397 407Z',
  },
  media: {
    anchor: [1086, 413],
    seam: [[1015, 356], [1075, 374], [1166, 349]],
    outline: 'M998 398 1001 382 1013 372 1014 336 1038 324 1055 317 1060 306 1074 301 1104 296 1122 301 1134 290 1147 290 1153 301 1149 312 1172 320 1172 340 1173 370 1183 373 1195 388 1203 390 1204 401 1181 410 1129 415 1050 414 1021 409Z',
  },
  pr: {
    anchor: [525, 649],
    seam: [[451, 585], [500, 601], [577, 581]],
    outline: 'M421 632 424 618 433 605 447 603 446 568 468 560 472 546 494 534 516 533 518 514 522 512 531 516 544 520 545 529 555 534 555 520 559 520 568 523 579 528 580 535 570 540 570 553 583 563 590 576 590 610 603 614 607 629 608 639 582 647 547 652 494 651 459 647 435 642Z',
  },
  cm: {
    anchor: [1070, 649],
    seam: [[1005, 582], [1061, 599], [1142, 581]],
    outline: 'M976 633Q978 620 987 611L996 589 1005 576 1005 560 1025 551 1043 550Q1055 536 1077 533L1103 534 1116 542 1124 554 1147 564 1147 601 1150 612 1167 623 1168 639Q1141 650 1120 651L1052 652 1008 649 986 641Z',
  },
  cafe: {
    anchor: [270, 521],
    seam: [[207, 452], [267, 469], [337, 450]],
    outline: 'M188 507 193 487 205 474 207 435 229 425 236 412 245 402 266 397 288 403 304 418 318 420 339 430 340 447 345 452 345 490 356 502 355 516Q335 524 305 526L249 525 212 522 196 517Z',
  },
  lounge: {
    anchor: [1312, 522],
    seam: [[1235, 452], [1295, 469], [1388, 451]],
    outline: 'M1209 512 1213 492 1224 477 1230 474 1230 441 1246 434 1251 425 1267 410 1286 404 1304 401 1324 402 1344 410 1360 423 1367 433 1388 436 1394 444 1394 475 1395 489 1408 503 1405 516 1382 523 1347 526 1274 526 1242 523Z',
  },
  greenhouse: {
    anchor: [625, 795],
    seam: [[548, 718], [590, 738], [677, 718]],
    outline: 'M518 780 523 765 525 744 531 731 539 732 549 708 566 693 585 684 603 680 623 684 656 697 673 707 679 725 680 746 685 732 692 732 699 751 700 773 704 778 703 788 676 796 642 799 572 797 540 792Z',
  },
  shop: {
    anchor: [794, 814],
    seam: [[724, 744], [787, 762], [861, 743]],
    outline: 'M706 796 710 778 720 766 721 738 740 720 760 716 767 709 781 702 797 700 812 705 823 716 845 716 862 726 869 736 869 764 875 777 882 792 882 803 861 812 829 818 771 818 738 813 713 805Z',
  },
  recreation: {
    anchor: [976, 796],
    seam: [[909, 728], [961, 744], [1035, 723]],
    outline: 'M878 781 887 763 895 755 897 728 905 721 922 712 937 701 953 699 964 692Q969 680 983 677L995 680 1003 688 1008 704 1024 710 1037 719 1039 738 1049 745 1054 757 1058 779 1054 787 1039 793 1004 799 950 799 910 794 891 790Z',
  },
}

export function hasReferenceBuilding(type) {
  return Object.hasOwn(artwork, type)
}

function AddedStory({ seam, color, trim, lift, animate }) {
  return <g transform={`translate(0 ${-lift})`}>
    <g className={animate ? 'architecture-new-floor' : undefined}>
      {seam.slice(0, -1).map(([leftX, leftY], index) => {
        const [rightX, rightY] = seam[index + 1]
        const width = rightX - leftX
        const slope = (rightY - leftY) / width
        const bays = Math.max(2, Math.round(width / 17))
        const bay = width / bays
        return <g key={leftX} transform={`matrix(1 ${slope} 0 1 ${leftX} ${leftY})`}>
          <rect x="-.3" y={-storyHeight} width={width + .6} height={storyHeight + .35} fill={color} />
          <rect x="-.3" y={-storyHeight} width={width + .6} height={storyHeight} fill={index ? '#f4ddbd' : '#332330'} opacity={index ? '.39' : '.25'} />
          <path d={`M0 -15H${width}M0 -1H${width}`} stroke={trim} strokeWidth="2" />
          {Array.from({ length: bays }, (_, n) => <g key={n} transform={`translate(${n * bay + 2.2} -12.4)`}>
            <rect width={bay - 4.4} height="9" rx="1" fill="#ffdf8b" stroke="#806349" strokeWidth=".75" />
            <path d={`M${(bay - 4.4) / 2} 0v9M1 6l3-4`} fill="none" stroke="#fff4c0" strokeWidth=".85" />
          </g>)}
        </g>
      })}
    </g>
  </g>
}

export function ReferenceBuildingArt({ type, design, level, label, rise, celebrating }) {
  const id = useId()
  const { anchor, seam, outline } = artwork[type]
  const [x, y, width, height] = boundsByType[type]
  const seamPoints = seam.map(([x, y]) => `${x} ${y}`).join(' ')
  const [[leftX, leftY], , [rightX, rightY]] = seam
  const trace = `M${leftX - 260} ${leftY} L${seamPoints} ${rightX + 260} ${rightY}`
  const image = <g clipPath={`url(#${id}-outline)`}>
    <svg x={x} y={y} width={width} height={height} viewBox={`${x} ${y} ${width} ${height}`} overflow="hidden">
      <image href={atlasUrl} width="1622" height="970" />
    </svg>
  </g>
  const lift = (level - 1) * storyHeight
  return <g className={`building-illustration ${celebrating ? 'unlock-celebrate' : ''}`} data-architecture={type}>
    <g transform={`scale(${artworkScale}) translate(${-anchor[0]} ${-anchor[1]})`}>
      <defs>
        <clipPath id={`${id}-outline`}><path d={outline} /></clipPath>
        <clipPath id={`${id}-base`}><path d={`${trace}V970H${leftX - 260}Z`} /></clipPath>
        <clipPath id={`${id}-roof`}><path d={`${trace}V0H${leftX - 260}Z`} /></clipPath>
      </defs>
      <g data-building-floor="1" clipPath={lift ? `url(#${id}-base)` : undefined}>{image}</g>
      {Array.from({ length: level - 1 }, (_, i) => <g key={i} data-building-floor={i + 2}>
        <AddedStory seam={seam} color={design.color} trim={design.trim} lift={i * storyHeight} animate={rise > 0 && i >= level - 1 - rise} />
      </g>)}
      {lift > 0 && <g transform={`translate(0 ${-lift})`}>
        <g className={rise ? 'architecture-rising-roof' : undefined} style={{ '--roof-rise': `${rise * storyHeight}px` }}
          clipPath={`url(#${id}-roof)`}>{image}</g>
        {rise > 0 && <g className="architecture-particles" fill={design.trim}>
          {[-25, -11, 8, 21, 32].map((x, i) => <circle key={x} cx={anchor[0] + x} cy={seam[1][1] - 10 - (i % 3) * 7} r={i % 2 ? 2 : 3} />)}
        </g>}
      </g>}
    </g>
    {label && <BuildingCaption label={label} maxed={level === MAX_BUILDING_FLOORS} />}
  </g>
}
