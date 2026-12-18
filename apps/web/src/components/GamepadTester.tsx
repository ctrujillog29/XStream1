import { useEffect, useState } from 'react';

interface PadSnapshot {
  index: number;
  id: string;
  axes: number[];
  pressedButtons: number[];
}

interface GamepadTesterProps {
  deadzone: number;
  onDeadzoneChange: (value: number) => void;
}

export function GamepadTester({ deadzone, onDeadzoneChange }: GamepadTesterProps) {
  const [pads, setPads] = useState<PadSnapshot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<number>(0);

  useEffect(() => {
    let rafId = 0;
    const poll = () => {
      const raw = navigator.getGamepads ? navigator.getGamepads() : [];
      const active: PadSnapshot[] = [];
      for (let i = 0; i < raw.length; i++) {
        const g = raw[i];
        if (g && g.connected) {
          const pressedButtons: number[] = [];
          g.buttons.forEach((btn, idx) => {
            if (btn.pressed || btn.value > 0.1) pressedButtons.push(idx);
          });
          active.push({
            index: g.index,
            id: g.id,
            axes: Array.from(g.axes),
            pressedButtons,
          });
        }
      }
      setPads(active.slice(0, 4));
      rafId = requestAnimationFrame(poll);
    };
    rafId = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const currentPad = pads[selectedSlot] ?? pads[0];
  const lx = currentPad?.axes[0] ?? 0;
  const ly = currentPad?.axes[1] ?? 0;
  const rx = currentPad?.axes[2] ?? 0;
  const ry = currentPad?.axes[3] ?? 0;

  const leftMag = Math.hypot(lx, ly);
  const rightMag = Math.hypot(rx, ry);
  const hasDrift = (leftMag > 0.03 && leftMag < deadzone) || (rightMag > 0.03 && rightMag < deadzone);
  const outsideDeadzone = leftMag >= deadzone || rightMag >= deadzone;

  const autoCalibrate = () => {
    const restNoise = Math.max(leftMag, rightMag);
    const recommended = Math.min(0.6, Math.max(0.15, Math.ceil((restNoise + 0.05) * 100) / 100));
    onDeadzoneChange(recommended);
  };

  return (
    <div style={{ border: '1px solid #333', borderRadius: '10px', padding: '14px', marginTop: '12px', background: '#141417' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <strong style={{ fontSize: '14px' }}>Probador y Calibrador de Mandos (4J)</strong>
        <span style={{ fontSize: '12px', color: pads.length > 0 ? '#4ade80' : '#f87171' }}>
          {pads.length > 0 ? `${pads.length} mando(s) activo(s)` : 'Presiona un botón en tu mando'}
        </span>
      </div>

      {pads.length > 0 && (
        <>
          <div style={{ display: 'flex', gap: '6px', marginBottom: '12px', flexWrap: 'wrap' }}>
            {pads.map((p, idx) => (
              <button
                key={p.index}
                type="button"
                onClick={() => setSelectedSlot(idx)}
                style={{
                  padding: '5px 10px',
                  borderRadius: '6px',
                  border: selectedSlot === idx ? '1px solid #22c55e' : '1px solid #444',
                  background: selectedSlot === idx ? '#166534' : '#222',
                  color: '#fff',
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
              >
                Jugador {idx + 1}
              </button>
            ))}
          </div>

          <div style={{ fontSize: '11px', color: '#aaa', marginBottom: '10px', wordBreak: 'break-word' }}>
            {currentPad.id}
          </div>

          <div style={{ display: 'flex', gap: '20px', justifyContent: 'center', marginBottom: '12px' }}>
            {[
              { label: 'Stick Izquierdo', x: lx, y: ly, mag: leftMag },
              { label: 'Stick Derecho', x: rx, y: ry, mag: rightMag },
            ].map((stick) => (
              <div key={stick.label} style={{ textAlign: 'center' }}>
                <div
                  style={{
                    width: '90px',
                    height: '90px',
                    borderRadius: '50%',
                    border: '1px solid #555',
                    position: 'relative',
                    background: '#0d0d10',
                    margin: '0 auto 6px',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      width: `${deadzone * 90}px`,
                      height: `${deadzone * 90}px`,
                      borderRadius: '50%',
                      border: '1px dashed #f59e0b',
                      background: 'rgba(245, 158, 11, 0.12)',
                      transform: 'translate(-50%, -50%)',
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: `${50 + stick.y * 42}%`,
                      left: `${50 + stick.x * 42}%`,
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      background: stick.mag >= deadzone ? '#22c55e' : '#f59e0b',
                      transform: 'translate(-50%, -50%)',
                    }}
                  />
                </div>
                <div style={{ fontSize: '11px' }}>{stick.label}</div>
                <div style={{ fontSize: '10px', color: '#888' }}>
                  X: {stick.x.toFixed(2)} · Y: {stick.y.toFixed(2)}
                </div>
              </div>
            ))}
          </div>

          <div style={{ fontSize: '12px', marginBottom: '10px' }}>
            Botones activos:{' '}
            <strong>
              {currentPad.pressedButtons.length > 0 ? currentPad.pressedButtons.join(', ') : 'Ninguno'}
            </strong>
          </div>

          <div style={{ borderTop: '1px solid #2a2a2e', paddingTop: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
              <span>Zona muerta anti-drift: <strong>{Math.round(deadzone * 100)}%</strong></span>
              <button
                type="button"
                onClick={autoCalibrate}
                style={{
                  background: '#2563eb',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '5px',
                  padding: '3px 8px',
                  fontSize: '11px',
                  cursor: 'pointer',
                }}
              >
                Auto-calibrar sin tocar sticks
              </button>
            </div>
            <input
              type="range"
              min="0.05"
              max="0.60"
              step="0.01"
              value={deadzone}
              onChange={(e) => onDeadzoneChange(parseFloat(e.target.value))}
              style={{ width: '100%' }}
            />
            <div style={{ fontSize: '11px', color: outsideDeadzone ? '#f87171' : hasDrift ? '#fbbf24' : '#4ade80', marginTop: '4px' }}>
              {outsideDeadzone
                ? 'Aviso: Un stick supera la zona muerta sin tocarlo (sube la zona muerta o pulsa Auto-calibrar).'
                : hasDrift
                ? 'Drift leve detectado, pero filtrado correctamente dentro de la zona muerta.'
                : 'Stick centrado y limpio.'}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
