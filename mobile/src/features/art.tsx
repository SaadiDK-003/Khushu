import History from "lucide-react-native/icons/history";
import Bell from "lucide-react-native/icons/bell";
import Share2 from "lucide-react-native/icons/share-2";
import Monitor from "lucide-react-native/icons/monitor";
import Clock from "lucide-react-native/icons/clock";
import FolderOpen from "lucide-react-native/icons/folder-open";
import FileDown from "lucide-react-native/icons/file-down";
import Archive from "lucide-react-native/icons/archive";
import CalendarCheck from "lucide-react-native/icons/calendar-check";
import Info from "lucide-react-native/icons/info";
import ShieldAlert from "lucide-react-native/icons/shield-alert";
import CircleAlert from "lucide-react-native/icons/circle-alert";
import PencilLine from "lucide-react-native/icons/pencil-line";
import AlarmClockPlus from "lucide-react-native/icons/alarm-clock-plus";
import ClockAlert from "lucide-react-native/icons/clock-alert";
import Pause from "lucide-react-native/icons/pause";
import Play from "lucide-react-native/icons/play";
import SkipForward from "lucide-react-native/icons/skip-forward";
import BatteryMedium from "lucide-react-native/icons/battery-medium";
import CodeXml from "lucide-react-native/icons/code-xml";
import CalendarDays from "lucide-react-native/icons/calendar-days";
import Plus from "lucide-react-native/icons/plus";
import Minus from "lucide-react-native/icons/minus";
import MapPin from "lucide-react-native/icons/map-pin";
import Mosque from "lucide-react-native/icons/mosque";
import SlidersHorizontal from "lucide-react-native/icons/sliders-horizontal";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import Sunrise from "lucide-react-native/icons/sunrise";
import Sun from "lucide-react-native/icons/sun";
import SunDim from "lucide-react-native/icons/sun-dim";
import Sunset from "lucide-react-native/icons/sunset";
import MoonStar from "lucide-react-native/icons/moon-star";
import Globe from "lucide-react-native/icons/globe";
import BellOff from "lucide-react-native/icons/bell-off";
import AlarmClock from "lucide-react-native/icons/alarm-clock";
import ChevronDown from "lucide-react-native/icons/chevron-down";
import ChevronUp from "lucide-react-native/icons/chevron-up";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import Check from "lucide-react-native/icons/check";
import RefreshCw from "lucide-react-native/icons/refresh-cw";
import X from "lucide-react-native/icons/x";
import TriangleAlert from "lucide-react-native/icons/triangle-alert";
import Svg, {
  Path,
  Rect,
  Circle,
  G,
  Defs,
  Stop,
  LinearGradient,
  RadialGradient,
} from "react-native-svg";

const icons = {
  history: History,
  bell: Bell,
  monitor: Monitor,
  share: Share2,
  clock: Clock,
  importFile: FolderOpen,
  exportFile: FileDown,
  archive: Archive,
  saved: CalendarCheck,
  info: Info,
  shield: ShieldAlert,
  issue: CircleAlert,
  edit: PencilLine,
  later: AlarmClockPlus,
  clockAlert: ClockAlert,
  pause: Pause,
  play: Play,
  skip: SkipForward,
  battery: BatteryMedium,
  developer: CodeXml,
  calendar: CalendarDays,
  plus: Plus,
  minus: Minus,
  pin: MapPin,
  prayers: Mosque,
  settings: SlidersHorizontal,
  right: ChevronRight,
  fajr: Sunrise,
  dhuhr: Sun,
  asr: SunDim,
  maghrib: Sunset,
  isha: MoonStar,
  globe: Globe,
  quiet: BellOff,
  alarm: AlarmClock,
  down: ChevronDown,
  up: ChevronUp,
  next: ArrowRight,
  check: Check,
  refresh: RefreshCw,
  close: X,
  warning: TriangleAlert,
};
export function Icon({
  name,
  color,
  size = 22,
  flip = false,
}: {
  name: keyof typeof icons;
  color: string;
  size?: number;
  flip?: boolean;
}) {
  const Symbol = icons[name];
  return (
    <Symbol
      accessible={false}
      size={size}
      color={color}
      strokeWidth={name === "minus" || name === "plus" ? 2.25 : 1.9}
      style={flip ? { transform: [{ scaleX: -1 }] } : undefined}
    />
  );
}

export function Mark({ color }: { color: string }) {
  return (
    <Svg width={38} height={38} viewBox="0 0 40 40">
      {Array.from({ length: 8 }, (_, i) => (
        <Path
          key={i}
          d="M20 1L26 10 20 18 14 10Z"
          transform={"rotate(" + i * 45 + " 20 20)"}
          stroke={color}
          fill="none"
          strokeWidth={1.6}
        />
      ))}
      <Circle cx={20} cy={20} r={4} fill="#C6A05C" />
    </Svg>
  );
}

function Tower({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`} fill="#0B3934">
      <Path d="M0 0L1 10 4 23H-4L-1 10ZM-4 24H4V39H-4ZM-7 39H7L4 44 6 115H-6L-4 44ZM-7 62H7L5 66H-5Z" />
      <Path d="M-7 39H7M-7 62H7M-4 24H4" stroke="#CDAB6E" strokeWidth=".9" />
      <Path d="M-1 28Q0 25 1 28V36H-1ZM-1 49Q0 46 1 49V57H-1Z" fill="#FBDE99" />
    </G>
  );
}

// Text stays in the native layout. The horizon can mirror independently for RTL.
export function Skyline({ rtl, compact }: { rtl: boolean; compact: boolean }) {
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 360 200"
      preserveAspectRatio="none"
      style={{ transform: [{ scaleX: rtl ? -1 : 1 }] }}
    >
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0.6" y2="1">
          <Stop stopColor="#0B3B35" />
          <Stop offset="0.62" stopColor="#196456" />
          <Stop offset="1" stopColor="#96AA81" />
        </LinearGradient>
        <LinearGradient id="contrast" x1="0" y1="0" x2="1" y2="0">
          <Stop stopColor="#072E26" stopOpacity={0.46} />
          <Stop offset="0.43" stopColor="#072E26" stopOpacity={0.36} />
          <Stop offset="0.68" stopColor="#072E26" stopOpacity={0} />
        </LinearGradient>
        <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
          <Stop stopColor="#104C3B" />
          <Stop offset="1" stopColor="#104C3B" stopOpacity={0} />
        </LinearGradient>
        <RadialGradient id="glow" cx="78%" cy="55%" rx="50%" ry="65%">
          <Stop stopColor="#F6CF89" stopOpacity={0.54} />
          <Stop offset="1" stopColor="#ECCD8F" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width="360" height="200" fill="url(#sky)" />
      <Rect width="360" height="200" fill="url(#glow)" />
      {compact && <Rect width="360" height="82" fill="url(#fade)" />}
      {[
        [14, 32],
        [196, 19],
        [183, 77],
        [232, 42],
        [249, 19],
        [300, 62],
        [342, 30],
        [220, 98],
        [291, 12],
        [116, 17],
        [146, 117],
        [32, 132],
        [350, 77],
        [269, 75],
        [209, 56],
        [321, 43],
        [247, 87],
      ].map(([x, y], i) => (
        <Circle
          key={i}
          cx={x}
          cy={y}
          r={i % 3 === 0 ? 1 : 0.65}
          fill="#FFEAC0"
          opacity={0.7}
        />
      ))}
      <Path
        fill="#FFE0A1"
        d="M281 27A17 17 0 1 0 295 52 20 20 0 1 1 281 27ZM295 27l1.4 4 4 1-4 1.4-1.4 4-1.4-4-4-1.4 4-1zM211 29l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"
      />
      <Path
        fill="#7FA68A"
        opacity=".5"
        d="M0 157Q49 127 107 146T209 133T299 121L360 99V200H0Z"
      />
      <Path
        fill="#4F8972"
        d="M0 139Q45 127 89 148T191 151Q260 108 305 134L360 112V200H0Z"
      />
      <Path
        fill="#246958"
        d="M0 155Q48 147 88 160T188 164Q220 160 274 133T360 125V200H0Z"
      />
      <Tower x={229} y={88} scale={0.76} />
      <Tower x={324} y={46} scale={1.08} />
      <G fill="#0B3934">
        <Path d="M234 171V142H244V134H250C237 108 272 108 278 89 284 108 319 108 306 134H312V142H327V180Z" />
        <Path
          d="M277 92V83H279V92ZM279 78a3 3 0 1 0 3 4 4 4 0 1 1-3-4Z"
          fill="#F8D591"
        />
        <Path d="M206 173V153H212Q206 145 222 136Q238 145 232 153H237V173ZM317 175V147H330Q322 134 341 125Q360 134 352 147H360V180Z" />
      </G>
      <Path
        stroke="#DAAF6C"
        strokeWidth=".85"
        d="M246 134H311M244 138H312M328 147H355M209 153H234"
      />
      {[251, 262, 273, 284, 295, 306, 218, 338, 347].map((x, i) => (
        <Path
          key={x}
          transform={`translate(${x} ${i < 6 ? 146 : 155})`}
          d="M-2 10V1Q0-4 2 1V10Z"
          fill="#F7CE80"
          opacity={i % 3 === 1 ? 0.5 : 0.95}
        />
      ))}
      <Path fill="#124D42" d="M0 164Q52 145 123 172T263 174L360 159V200H0Z" />
      <Path
        fill="#092F2C"
        d="M0 185Q54 165 88 179T193 178Q241 156 278 167T360 154V200H0Z"
      />
      {[166, 181, 192, 201, 212, 316, 356, 76, 84].map((x, i) => (
        <Path
          key={x}
          transform={`translate(${x} ${x < 100 ? 182 : x > 310 ? 169 : 180})`}
          d={`M0 0Q-8 -3 0 -${16 + (i % 4) * 6}Q8 -3 0 0`}
          fill="#092F2C"
        />
      ))}
      {!compact && <Rect width="360" height="200" fill="url(#contrast)" />}
    </Svg>
  );
}
