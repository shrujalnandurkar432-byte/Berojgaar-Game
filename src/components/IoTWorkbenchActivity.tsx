import { useMemo, useState } from 'react';
import { Cable, Cpu, Play, RotateCcw, Trash2, Usb, Volume2, X, Zap } from 'lucide-react';
import {
  IOT_PROJECTS,
  validateIoTBuild,
  type IoTProjectId,
  type WireConnection,
} from '../game/activities';
import { audioEngine } from '../game/audio';
import type { Locale, LocalizedText } from '../game/types';

interface Props {
  locale: Locale;
  onComplete: (projectId: IoTProjectId) => void;
  onClose: () => void;
}

interface PinNode {
  id: string;
  label: string;
  x: number;
  y: number;
  color: string;
}

const WIRE_COLORS = ['#E63946', '#2A9D8F', '#F4A261', '#457B9D', '#2B2D42', '#9B5DE5'];

export function IoTWorkbenchActivity({ locale, onComplete, onClose }: Props) {
  const [projectId, setProjectId] = useState<IoTProjectId>('water_tank');
  const project = IOT_PROJECTS[projectId];

  const [placed, setPlaced] = useState({
    esp32: false,
    sensor: false,
    led: false,
    resistor: false,
    usb: false,
  });
  const [wires, setWires] = useState<WireConnection[]>([]);
  const [selectedPin, setSelectedPin] = useState<string | null>(null);
  const [code, setCode] = useState(project.starterCode);
  const [showHint, setShowHint] = useState(false);
  const [errors, setErrors] = useState<LocalizedText[]>([]);
  const [uploadedOk, setUploadedOk] = useState(false);
  const [sensorValue, setSensorValue] = useState(42);
  const [probeReading, setProbeReading] = useState<string>('0.00 V');
  const [serialLog, setSerialLog] = useState<string[]>([
    'Ready. Place ESP32, Sensor, 220Ω Resistor, and LED to begin.',
  ]);

  const switchProject = (nextId: IoTProjectId) => {
    setProjectId(nextId);
    setCode(IOT_PROJECTS[nextId].starterCode);
    setPlaced({ esp32: false, sensor: false, led: false, resistor: false, usb: false });
    setWires([]);
    setSelectedPin(null);
    setErrors([]);
    setUploadedOk(false);
    setProbeReading('0.00 V');
    setSerialLog([`Loaded project: ${IOT_PROJECTS[nextId].title.en}`]);
    audioEngine.playSfx('click');
  };

  // Pin layout inside workbench SVG (640x360)
  const pins = useMemo<PinNode[]>(() => {
    const list: PinNode[] = [];
    if (placed.esp32) {
      list.push(
        { id: 'esp:3V3', label: '3V3', x: 184, y: 120, color: '#E63946' },
        { id: 'esp:5V', label: '5V', x: 184, y: 155, color: '#FF7043' },
        { id: 'esp:GND', label: 'GND', x: 184, y: 190, color: '#2B2D42' },
        { id: 'esp:GPIO2', label: 'GPIO2', x: 184, y: 225, color: '#F4A261' },
        { id: 'esp:GPIO4', label: 'GPIO4', x: 184, y: 260, color: '#E9C46A' },
        { id: 'esp:GPIO5', label: 'GPIO5', x: 184, y: 295, color: '#A8DADC' },
        { id: 'esp:GPIO18', label: 'GPIO18', x: 256, y: 190, color: '#457B9D' },
        { id: 'esp:GPIO34', label: 'GPIO34', x: 256, y: 225, color: '#2A9D8F' },
      );
    }
    if (placed.sensor) {
      list.push(
        { id: 'sensor:VCC', label: 'VCC', x: 372, y: 105, color: '#E63946' },
        { id: 'sensor:GND', label: 'GND', x: 422, y: 105, color: '#2B2D42' },
        { id: `sensor:${project.sensorPin}`, label: project.sensorPin, x: 474, y: 105, color: '#457B9D' },
      );
    }
    if (placed.resistor) {
      list.push(
        { id: 'res:1', label: 'R1', x: 382, y: 215, color: '#C9A86A' },
        { id: 'res:2', label: 'R2', x: 468, y: 215, color: '#C9A86A' },
      );
    }
    if (placed.led) {
      list.push(
        { id: 'led:A', label: 'LED+', x: 540, y: 235, color: '#E07A5F' },
        { id: 'led:K', label: 'LED-', x: 582, y: 235, color: '#2B2D42' },
      );
    }
    return list;
  }, [placed, project.sensorPin]);

  const pinMap = useMemo(() => {
    const m = new Map<string, PinNode>();
    pins.forEach((p) => m.set(p.id, p));
    return m;
  }, [pins]);

  const handlePlaceComponent = (part: keyof typeof placed) => {
    audioEngine.playSfx(part === 'usb' ? 'usb_plug' : 'place');
    setPlaced((prev) => {
      const next = { ...prev, [part]: !prev[part] };
      if (!next[part]) {
        const prefix = part === 'esp32' ? 'esp:' : part === 'resistor' ? 'res:' : `${part}:`;
        setWires((w) => w.filter((wire) => !wire.from.startsWith(prefix) && !wire.to.startsWith(prefix)));
      }
      return next;
    });
    setUploadedOk(false);
    setSerialLog((logs) => [...logs.slice(-4), `${part.toUpperCase()} ${placed[part] ? 'removed' : 'placed on workbench'}.`]);
  };

  const handlePinClick = (pinId: string) => {
    if (!selectedPin) {
      setSelectedPin(pinId);
      audioEngine.playSfx('pickup');
      return;
    }
    if (selectedPin === pinId) {
      setSelectedPin(null);
      return;
    }
    const exists = wires.some(
      (w) => (w.from === selectedPin && w.to === pinId) || (w.from === pinId && w.to === selectedPin),
    );
    if (!exists) {
      const color = WIRE_COLORS[wires.length % WIRE_COLORS.length];
      setWires((prev) => [...prev, { from: selectedPin, to: pinId, color }]);
      audioEngine.playSfx('wire_snap');
      setSerialLog((logs) => [...logs.slice(-4), `Connected ${selectedPin} ↔ ${pinId}`]);
    }
    setSelectedPin(null);
    setUploadedOk(false);
  };

  const handleMultimeterCheck = () => {
    const check = validateIoTBuild({ projectId, placed, wires, code });
    const v = `${check.voltageReading.toFixed(2)} V`;
    setProbeReading(v);
    audioEngine.playSfx('led_beep');
    setSerialLog((logs) => [...logs.slice(-4), `Multimeter Probe on VCC/GND: ${v}`]);
  };

  const handleCompileUpload = () => {
    const res = validateIoTBuild({ projectId, placed, wires, code });
    setErrors(res.errors);
    setProbeReading(`${res.voltageReading.toFixed(2)} V`);

    if (!res.ok) {
      setUploadedOk(false);
      audioEngine.playSfx('compile_err');
      setSerialLog((logs) => [...logs.slice(-3), `Build failed (${res.errors.length} issue${res.errors.length > 1 ? 's' : ''}). Check diagnostics below.`]);
      return;
    }

    setUploadedOk(true);
    audioEngine.playSfx('compile_ok');
    const celebrateText =
      locale === 'hi'
        ? 'अरे वाह! ESP32 पर कोड अपलोड हो गया और LED काम कर रही है!'
        : locale === 'mr'
          ? 'व्वा! ESP32 वर कोड अपलोड झाला आणि LED सुरू झाली!'
          : locale === 'hinglish'
            ? 'Yes! ESP32 pe code upload ho gaya, sensor aur LED live kaam kar rahe hain!'
            : 'Yes! Code compiled, flashed to ESP32, and the sensor LED works live!';
    setSerialLog([
      `Compiling for ESP32-WROOM... OK`,
      `Uploaded to ${res.matchedLedPin} (LED) & ${res.matchedSensorPin} (${project.sensorPin})`,
      `Move the ${project.sensorLabel.en} slider to test your live circuit!`,
    ]);
    audioEngine.speak(celebrateText, locale, 'shru', 'proud', true);
  };

  const ledIsTriggered =
    uploadedOk && (projectId === 'water_tank' ? sensorValue >= 80 : sensorValue < 35);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0E12]/92 p-2 md:p-4"
      role="dialog"
      aria-label="Interactive IoT Electronics Workbench"
      data-testid="iot-activity"
    >
      <div className="flex max-h-[95vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#7EA8BE]/40 bg-[#14171D] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#7EA8BE]/25 bg-[#101318] px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <Cpu className="h-5 w-5 text-[#F2C14E]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#FAF0DD]">
                {project.title[locale]}
              </h2>
              <p className="text-xs text-[#AFC2D1]">{project.goal[locale]}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(['water_tank', 'balcony_light'] as const).map((pid) => (
              <button
                key={pid}
                type="button"
                onClick={() => switchProject(pid)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                  projectId === pid
                    ? 'bg-[#7EA8BE] text-[#0E1318]'
                    : 'border border-[#7EA8BE]/30 text-[#C9D6E0] hover:bg-[#1E242D]'
                }`}
              >
                {pid === 'water_tank' ? 'Water Tank' : 'Balcony LED'}
              </button>
            ))}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close IoT workbench"
              className="rounded-md border border-[#7EA8BE]/30 p-1.5 text-[#D2DCE5] hover:bg-[#1F2530]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body: Left Breadboard/Circuit + Right Laptop Code Editor */}
        <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-3 lg:grid-cols-12">
          {/* Left 7 cols: Component Tray + Interactive Wiring Bench */}
          <div className="flex flex-col gap-2.5 lg:col-span-7">
            {/* Component Picker Tray */}
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#7EA8BE]/25 bg-[#1B1F27] p-2.5">
              {(
                [
                  { id: 'esp32', label: 'ESP32 Board' },
                  { id: 'sensor', label: project.sensorName },
                  { id: 'resistor', label: '220Ω Resistor' },
                  { id: 'led', label: projectId === 'water_tank' ? 'Red LED' : 'Green LED' },
                  { id: 'usb', label: 'USB Cable' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handlePlaceComponent(item.id)}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    placed[item.id]
                      ? 'bg-[#2A9D8F] text-[#081F1C]'
                      : 'border border-[#7EA8BE]/35 bg-[#252B36] text-[#EDF2F7] hover:bg-[#323A49]'
                  }`}
                >
                  {item.id === 'usb' && <Usb className="h-3.5 w-3.5" />}
                  <span>{placed[item.id] ? `✓ ${item.label}` : `+ ${item.label}`}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setWires([]);
                  setSelectedPin(null);
                  setUploadedOk(false);
                }}
                className="ml-auto flex items-center gap-1 rounded-md border border-[#E07A5F]/40 px-2 py-1 text-xs text-[#EFA38E] hover:bg-[#2F2120]"
              >
                <Trash2 className="h-3 w-3" /> Clear Wires
              </button>
            </div>

            {/* Interactive SVG Breadboard & ESP32 Workbench */}
            <div className="relative rounded-xl border border-[#7EA8BE]/30 bg-[#1F2924] p-1">
              <svg viewBox="0 0 640 360" className="w-full select-none">
                {/* Green soldering mat grid */}
                <defs>
                  <pattern id="pcbGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                    <path d="M24 0 L0 0 0 24" fill="none" stroke="rgba(160,210,185,0.12)" strokeWidth="1" />
                  </pattern>
                </defs>
                <rect width="640" height="360" fill="#1E352C" />
                <rect width="640" height="360" fill="url(#pcbGrid)" />

                {/* Breadboard */}
                <rect x="332" y="72" width="286" height="244" rx="10" fill="#EFECE4" stroke="#7A7366" strokeWidth="3" />
                <line x1="348" y1="90" x2="602" y2="90" stroke="#C93B2B" strokeWidth="2.5" opacity="0.6" />
                <line x1="348" y1="300" x2="602" y2="300" stroke="#2D6A9F" strokeWidth="2.5" opacity="0.6" />

                {/* USB Cable */}
                {placed.usb && (
                  <path d="M 110 88 C 70 30, 20 120, 42 290" stroke="#181A1F" strokeWidth="10" fill="none" strokeLinecap="round" />
                )}

                {/* ESP32 DevKit */}
                {placed.esp32 && (
                  <g>
                    <rect x="66" y="88" width="124" height="226" rx="8" fill="#1E242D" stroke="#8997A6" strokeWidth="2.5" />
                    <rect x="92" y="102" width="72" height="58" rx="4" fill="#B5BDC5" stroke="#5A636E" strokeWidth="2" />
                    <text x="128" y="135" textAnchor="middle" fill="#1E242D" fontSize="11" fontWeight="800">
                      ESP32
                    </text>
                    <text x="128" y="210" textAnchor="middle" fill="#8FB8D1" fontSize="10">
                      WROOM-32
                    </text>
                    <circle cx="128" cy="286" r="6" fill={placed.usb ? '#52B788' : '#3C444F'} />
                  </g>
                )}

                {/* Sensor */}
                {placed.sensor && (
                  <g>
                    <rect x="352" y="114" width="142" height="58" rx="8" fill={projectId === 'water_tank' ? '#2A628F' : '#3A6B4C'} stroke="#DCE7EE" strokeWidth="2" />
                    <circle cx="388" cy="143" r="14" fill="#D2D8DE" stroke="#4D555E" strokeWidth="2" />
                    <circle cx="456" cy="143" r="14" fill="#D2D8DE" stroke="#4D555E" strokeWidth="2" />
                    <text x="422" y="176" textAnchor="middle" fill="#2A323B" fontSize="10.5" fontWeight="700">
                      {project.sensorName}
                    </text>
                  </g>
                )}

                {/* 220Ω Resistor */}
                {placed.resistor && (
                  <g>
                    <line x1="382" y1="215" x2="468" y2="215" stroke="#BFC7CE" strokeWidth="4" />
                    <rect x="401" y="205" width="48" height="20" rx="6" fill="#E3C493" stroke="#594127" strokeWidth="2" />
                    <rect x="410" y="205" width="5" height="20" fill="#B83227" />
                    <rect x="420" y="205" width="5" height="20" fill="#B83227" />
                    <rect x="430" y="205" width="5" height="20" fill="#6E4423" />
                    <text x="425" y="242" textAnchor="middle" fill="#3B2E22" fontSize="10.5" fontWeight="700">
                      220Ω
                    </text>
                  </g>
                )}

                {/* LED (glows brightly when uploaded & sensor condition triggers!) */}
                {placed.led && (
                  <g>
                    {ledIsTriggered && (
                      <circle
                        cx="561"
                        cy="202"
                        r="34"
                        fill={projectId === 'water_tank' ? 'rgba(255,68,58,0.45)' : 'rgba(82,216,136,0.45)'}
                      />
                    )}
                    <line x1="540" y1="220" x2="540" y2="235" stroke="#9AA3AB" strokeWidth="4" />
                    <line x1="582" y1="220" x2="582" y2="235" stroke="#9AA3AB" strokeWidth="4" />
                    <path
                      d="M542,222 L542,196 A19,19 0 0 1 580,196 L580,222 Z"
                      fill={
                        ledIsTriggered
                          ? projectId === 'water_tank'
                            ? '#FF443A'
                            : '#44E584'
                          : projectId === 'water_tank'
                            ? '#7D2824'
                            : '#225937'
                      }
                      stroke="#2B2F36"
                      strokeWidth="2.5"
                    />
                  </g>
                )}

                {/* Curved Jumper Wires (click to remove) */}
                {wires.map((w, idx) => {
                  const a = pinMap.get(w.from);
                  const b = pinMap.get(w.to);
                  if (!a || !b) return null;
                  const midX = (a.x + b.x) / 2;
                  const midY = Math.min(a.y, b.y) - 34 - (idx % 3) * 14;
                  return (
                    <path
                      key={`${w.from}-${w.to}`}
                      d={`M ${a.x} ${a.y} Q ${midX} ${midY} ${b.x} ${b.y}`}
                      stroke={w.color}
                      strokeWidth="4.5"
                      fill="none"
                      strokeLinecap="round"
                      className="cursor-pointer hover:opacity-75"
                      onClick={() => {
                        setWires((prev) => prev.filter((_, i) => i !== idx));
                        audioEngine.playSfx('click');
                        setUploadedOk(false);
                      }}
                    />
                  );
                })}

                {/* Interactive Pin Terminals */}
                {pins.map((pin) => {
                  const active = selectedPin === pin.id;
                  const isLedOrRes = pin.id.startsWith('led:') || pin.id.startsWith('res:');
                  return (
                    <g
                      key={pin.id}
                      onClick={() => handlePinClick(pin.id)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={pin.x}
                        cy={pin.y}
                        r={active ? 10.5 : 8}
                        fill={active ? '#F6D37C' : pin.color}
                        stroke="#FFFFFF"
                        strokeWidth={active ? 3 : 1.5}
                        role="button"
                        aria-label={`Pin ${pin.id}`}
                      />
                      <text
                        pointerEvents="none"
                        x={pin.x + (pin.x < 220 ? -13 : pin.x > 260 ? 0 : 13)}
                        y={pin.y + (pin.y === 105 ? -13 : isLedOrRes ? 20 : 4)}
                        textAnchor={pin.x < 220 ? 'end' : pin.x > 260 ? 'middle' : 'start'}
                        fill={pin.y === 105 || pin.x > 330 ? '#1A1E24' : '#FAF0DD'}
                        fontSize="10.5"
                        fontWeight="700"
                      >
                        {pin.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 text-xs text-[#C7D4C9]">
                <span className="flex items-center gap-1.5">
                  <Cable className="h-3.5 w-3.5 text-[#F6D37C]" />
                  {selectedPin
                    ? `Click target pin to wire from ${selectedPin}`
                    : 'Click any two pins to route a jumper wire. Click a wire to unplug.'}
                </span>
                <button
                  type="button"
                  onClick={handleMultimeterCheck}
                  className="flex items-center gap-1 rounded bg-[#252B36] px-2 py-1 font-mono text-[#F6D37C] hover:bg-[#343C4A]"
                >
                  <Zap className="h-3 w-3" /> Multimeter: {probeReading}
                </button>
              </div>
            </div>

            {/* Live Simulated Hardware Test Slider (lights up LED once uploaded!) */}
            {uploadedOk && (
              <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#52B788]/50 bg-[#14261E] px-4 py-3">
                <div className="flex-1 min-w-[180px]">
                  <div className="mb-1 flex justify-between text-xs font-bold text-[#95D5B2]">
                    <span>{project.sensorLabel[locale]} Simulator</span>
                    <span>{sensorValue}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sensorValue}
                    onChange={(e) => setSensorValue(Number(e.target.value))}
                    className="w-full accent-[#52B788]"
                    aria-label="Sensor level simulator"
                  />
                </div>
                <div className="text-xs font-bold">
                  {ledIsTriggered ? (
                    <span className="text-[#FF8A80]">● LED ON (ALERT!)</span>
                  ) : (
                    <span className="text-[#A8B8AE]">○ LED OFF (Normal)</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onComplete(projectId)}
                  className="rounded-lg bg-[#52B788] px-4 py-2 text-xs font-bold text-[#091D14] hover:bg-[#6BC89C]"
                >
                  Save Working Project ✓
                </button>
              </div>
            )}
          </div>

          {/* Right 5 cols: Shru's Editable Laptop Arduino Code Editor */}
          <div className="flex flex-col gap-2.5 lg:col-span-5">
            <div className="flex items-center justify-between rounded-t-xl border border-[#7EA8BE]/25 bg-[#0F1217] px-3 py-2">
              <span className="font-mono text-xs font-semibold text-[#F6D37C]">
                {projectId}.ino — Arduino IDE
              </span>
              <button
                type="button"
                onClick={() => setShowHint((h) => !h)}
                className="text-xs text-[#9AC2D9] underline"
              >
                {showHint ? 'Hide Hint' : 'Show Hint'}
              </button>
            </div>
            {showHint && (
              <div className="rounded-lg border border-[#F2C14E]/35 bg-[#261E16] px-3 py-2 text-xs text-[#F4D99B]">
                {project.solutionHint[locale]}
              </div>
            )}
            <textarea
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setUploadedOk(false);
              }}
              spellCheck={false}
              aria-label="Arduino IoT code editor"
              className="min-h-[260px] flex-1 resize-y rounded-lg border border-[#7EA8BE]/30 bg-[#0D1014] p-3 font-mono text-xs leading-relaxed text-[#E2EBF2] focus:border-[#F2C14E] focus:outline-none"
            />

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleCompileUpload}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#D97B29] px-4 py-2.5 text-sm font-bold text-[#1A110A] hover:bg-[#E88C3B]"
              >
                <Play className="h-4 w-4" /> Compile & Upload
              </button>
              <button
                type="button"
                onClick={() => {
                  setCode(project.starterCode);
                  setErrors([]);
                  setUploadedOk(false);
                }}
                className="rounded-lg border border-[#7EA8BE]/30 px-3 py-2 text-xs text-[#C7D4DF] hover:bg-[#1E242E]"
                aria-label="Reset code"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            {/* Diagnostics / Errors */}
            {errors.length > 0 && (
              <div className="max-h-36 overflow-y-auto rounded-lg border border-[#C94B3D]/60 bg-[#2A1614] p-2.5 text-xs text-[#FFD5CF] space-y-1">
                {errors.map((err, i) => (
                  <div key={i}>• {err[locale]}</div>
                ))}
              </div>
            )}

            {/* Serial Monitor */}
            <div className="rounded-lg border border-[#7EA8BE]/25 bg-[#0A0C0F] p-2.5 font-mono text-[11px] text-[#7FE0A4]">
              <div className="mb-1 flex items-center justify-between text-[#8899A6]">
                <span>Serial Monitor @ 115200</span>
                <Volume2 className="h-3 w-3" />
              </div>
              {serialLog.slice(-4).map((l, i) => (
                <div key={i}>{'>'} {l}</div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
