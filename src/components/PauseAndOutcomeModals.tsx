import React from 'react';
import { CameraPerspectiveMode, GameSettings, GraphicsQuality } from '../types/game';

interface PauseModalProps {
  onResume: () => void;
  onSave: () => void;
  onOpenSettings: () => void;
  onReturnTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onSave,
  onOpenSettings,
  onReturnTitle,
}) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/70">
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Jogo Pausado"
      className="w-full max-w-sm rounded-lg border border-slate-700 bg-[#0d131f] p-6 shadow-2xl space-y-4 text-center"
    >
      <h2 className="text-2xl font-bold text-slate-100 font-display">PAUSADO</h2>
      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onResume}
          className="w-full py-2.5 rounded-md bg-red-600 hover:bg-red-500 text-white font-semibold text-sm cursor-pointer"
        >
          Continuar
        </button>
        <button
          type="button"
          onClick={onSave}
          className="w-full py-2.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-medium text-sm cursor-pointer"
        >
          Salvar Progresso
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full py-2.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-medium text-sm cursor-pointer"
        >
          Configurações
        </button>
        <button
          type="button"
          onClick={onReturnTitle}
          className="w-full py-2.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-medium text-sm cursor-pointer"
        >
          Voltar ao Menu Inicial
        </button>
      </div>
    </div>
  </div>
);

interface OutcomeModalProps {
  victory: boolean;
  summary: { level: number; kills: number; coins: number; bossHpPct: number };
  onAction: () => void;
  onReturnTitle: () => void;
}

export const OutcomeModal: React.FC<OutcomeModalProps> = ({
  victory,
  summary,
  onAction,
  onReturnTitle,
}) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
    <div
      role="dialog"
      aria-modal="true"
      aria-label={victory ? 'Capítulo 1 Concluído' : 'Derrota'}
      className="w-full max-w-md rounded-lg border border-slate-700 bg-[#0d131f] p-6 shadow-2xl space-y-5 text-center"
    >
      <div>
        <h2
          className={`text-2xl font-bold font-display ${
            victory ? 'text-amber-300' : 'text-red-400'
          }`}
        >
          {victory ? 'CAPÍTULO 1 CONCLUÍDO' : 'DEOOR CAIU EM COMBATE'}
        </h2>
        <p className="mt-2 text-sm text-slate-300 leading-relaxed">
          {victory
            ? 'A visão dos Sete Núcleos Primordiais ecoou em Eldoria. O Stand Vazio Carmesim agora responde ao seu chamado — e as demais regiões aguardam sua exploração!'
            : 'A energia do Vazio superou sua resistência. Recupere suas forças em Eldoria e ajuste seus equipamentos e atributos.'}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-md border border-slate-800 bg-slate-900/75 p-3 font-mono-num">
        <div>
          <div className="text-[11px] text-slate-400">Nível</div>
          <div className="text-base font-bold text-slate-100">{summary.level}</div>
        </div>
        <div>
          <div className="text-[11px] text-slate-400">Inimigos</div>
          <div className="text-base font-bold text-slate-100">{summary.kills}</div>
        </div>
        <div>
          <div className="text-[11px] text-slate-400">Moedas</div>
          <div className="text-base font-bold text-amber-300">{summary.coins}</div>
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          data-start="true"
          onClick={onAction}
          className="w-full py-3 rounded-md bg-red-600 hover:bg-red-500 text-white font-semibold text-sm cursor-pointer"
        >
          {victory ? 'Continuar Explorando Eldoria' : 'Tentar Novamente'}
        </button>
        <button
          type="button"
          onClick={onReturnTitle}
          className="w-full py-2.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm cursor-pointer"
        >
          Menu Inicial
        </button>
      </div>
    </div>
  </div>
);

interface SettingsModalProps {
  settings: GameSettings;
  onUpdate: (next: GameSettings) => void;
  onRestartGraphics?: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdate,
  onRestartGraphics,
  onClose,
}) => {
  const currentDeviceMode = settings.deviceMode ?? 'auto';
  const [gfxResetNotice, setGfxResetNotice] = React.useState(false);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Configurações"
        className="w-full max-w-md rounded-lg border border-slate-700 bg-[#0d131f] p-6 shadow-2xl space-y-4"
      >
        <h2 className="text-xl font-bold text-slate-100 font-display">Configurações</h2>

        <div className="space-y-3 text-sm">
          <div className="rounded border border-slate-800 bg-slate-900/70 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-200 font-medium">Modo de Controle (PC / Mobile)</span>
              <span className="text-[11px] font-semibold text-amber-300">
                {currentDeviceMode === 'pc'
                  ? 'Modo PC'
                  : currentDeviceMode === 'mobile'
                    ? 'Modo Mobile'
                    : 'Automático'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Selecionar Modo PC ou Mobile">
              <button
                type="button"
                data-testid="settings-mode-auto"
                onClick={() =>
                  onUpdate({
                    ...settings,
                    deviceMode: 'auto',
                    showTouchControls: 'auto',
                  })
                }
                className={`py-1.5 px-2 rounded text-xs font-semibold border transition-colors cursor-pointer ${
                  currentDeviceMode === 'auto'
                    ? 'bg-amber-500/25 border-amber-300 text-amber-200'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
              >
                Automático
              </button>
              <button
                type="button"
                data-testid="settings-mode-pc"
                onClick={() =>
                  onUpdate({
                    ...settings,
                    deviceMode: 'pc',
                    showTouchControls: 'off',
                  })
                }
                className={`py-1.5 px-2 rounded text-xs font-semibold border transition-colors cursor-pointer ${
                  currentDeviceMode === 'pc'
                    ? 'bg-cyan-600/35 border-cyan-300 text-cyan-100'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
              >
                Modo PC
              </button>
              <button
                type="button"
                data-testid="settings-mode-mobile"
                onClick={() =>
                  onUpdate({
                    ...settings,
                    deviceMode: 'mobile',
                    showTouchControls: 'always',
                  })
                }
                className={`py-1.5 px-2 rounded text-xs font-semibold border transition-colors cursor-pointer ${
                  currentDeviceMode === 'mobile'
                    ? 'bg-emerald-600/35 border-emerald-300 text-emerald-100'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
              >
                Modo Mobile
              </button>
            </div>
            <p className="text-[11px] text-slate-400 leading-snug">
              No Modo PC usa teclado, atalhos na barra e mouse livre em 1ª pessoa; no Modo Mobile ativa analógico 360° e botões táteis.
            </p>
          </div>

          <label className="flex items-center justify-between rounded border border-slate-800 bg-slate-900/70 p-3 cursor-pointer">
            <span className="text-slate-200">Efeitos Sonoros</span>
            <input
              type="checkbox"
              checked={!settings.muted}
              onChange={(e) => onUpdate({ ...settings, muted: !e.target.checked })}
              className="h-4 w-4 accent-red-600"
            />
          </label>

          <div className="flex items-center justify-between rounded border border-slate-800 bg-slate-900/70 p-3">
            <span className="text-slate-200">Controles Touch (Analógico 360°)</span>
            <select
              value={settings.showTouchControls}
              onChange={(e) =>
                onUpdate({
                  ...settings,
                  showTouchControls: e.target.value as GameSettings['showTouchControls'],
                })
              }
              className="rounded bg-slate-800 border border-slate-700 px-2 py-1 text-xs text-slate-100"
            >
              <option value="auto">Automático</option>
              <option value="always">Sempre Mostrar</option>
              <option value="off">Ocultar</option>
            </select>
          </div>

          <div className="flex items-center justify-between rounded border border-slate-800 bg-slate-900/70 p-3">
            <span className="text-slate-200">Perspectiva da Câmera</span>
            <select
              value={settings.cameraMode ?? 'angled_3d'}
              onChange={(e) =>
                onUpdate({
                  ...settings,
                  cameraMode: e.target.value as CameraPerspectiveMode,
                })
              }
              className="rounded bg-slate-800 border border-slate-700 px-2 py-1 text-xs text-slate-100"
            >
              <option value="angled_3d">3D Lateral (Padrão)</option>
              <option value="front_3d">3D Frontal</option>
              <option value="top_down">2D Clássica</option>
              <option value="first_person">1ª Pessoa</option>
            </select>
          </div>

          <div className="flex items-center justify-between rounded border border-slate-800 bg-slate-900/70 p-3">
            <span className="text-slate-200">Qualidade Gráfica 3D</span>
            <select
              data-testid="settings-graphics-quality"
              value={settings.graphicsQuality ?? 'auto'}
              onChange={(e) =>
                onUpdate({
                  ...settings,
                  graphicsQuality: e.target.value as GraphicsQuality,
                })
              }
              className="rounded bg-slate-800 border border-slate-700 px-2 py-1 text-xs text-slate-100"
            >
              <option value="auto">Automática</option>
              <option value="high">Alta (Sombras & Detalhes)</option>
              <option value="medium">Média (Equilibrada)</option>
              <option value="low">Leve (Desempenho)</option>
            </select>
          </div>

          <label className="flex items-center justify-between rounded border border-slate-800 bg-slate-900/70 p-3 cursor-pointer">
            <span className="text-slate-200">Tremor de Câmera em Impactos</span>
            <input
              type="checkbox"
              checked={settings.cameraShake}
              onChange={(e) => onUpdate({ ...settings, cameraShake: e.target.checked })}
              className="h-4 w-4 accent-red-600"
            />
          </label>

          {onRestartGraphics && (
            <div className="rounded border border-slate-800 bg-slate-900/70 p-3 space-y-2">
              <button
                type="button"
                data-testid="settings-restart-graphics"
                onClick={() => {
                  onRestartGraphics();
                  setGfxResetNotice(true);
                  window.setTimeout(() => setGfxResetNotice(false), 3200);
                }}
                className="w-full rounded border border-sky-500/50 bg-sky-950/60 hover:bg-sky-900/70 px-3 py-2 text-xs font-semibold text-sky-200 transition cursor-pointer"
              >
                Reiniciar Vídeo 3D e Limpar Memória Gráfica
              </button>
              {gfxResetNotice && (
                <p className="text-[11px] text-emerald-300 text-center">
                  Memória gráfica reiniciada. Suas configurações foram mantidas.
                </p>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-md bg-red-600 hover:bg-red-500 text-white font-semibold text-sm cursor-pointer"
        >
          Fechar
        </button>
      </div>
    </div>
  );
};

export const CreditsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Créditos"
      className="w-full max-w-md rounded-lg border border-slate-700 bg-[#0d131f] p-6 shadow-2xl space-y-4"
    >
      <h2 className="text-xl font-bold text-slate-100 font-display">ANIME LEGENDS — Créditos</h2>
      <div className="space-y-2 text-sm text-slate-300 leading-relaxed">
        <p>
          <strong>Universo:</strong> Crônicas de Eldoria — Capítulo 1: O Despertar da Ruptura.
        </p>
        <p>
          <strong>Personagens:</strong> Deoor, Lyra, Borin, Eron e o Guardião Corrompido.
        </p>
        <p>
          <strong>Motor:</strong> Phaser 3 + TypeScript + React + Áudio Procedural Web Audio API.
        </p>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="w-full py-2.5 rounded-md bg-red-600 hover:bg-red-500 text-white font-semibold text-sm cursor-pointer"
      >
        Voltar
      </button>
    </div>
  </div>
);
