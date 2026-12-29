import React from 'react';
import {
  Home,
  Play,
  RefreshCw,
  Save,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CONTROL_ACTIONS,
  DEFAULT_AUDIO_MIX,
  DEFAULT_KEYBINDS,
  DEFAULT_MOUSE_SENSITIVITY,
  assignKeybind,
  clampMouseSensitivity,
  formatKeyCodeLabel,
  normalizeAudioMix,
  resolveKeybinds,
} from '../data/controlsConfig';
import { normalizeCameraMode } from '../game/world/CameraPerspective';
import {
  AudioMixSettings,
  CameraPerspectiveMode,
  ControlActionId,
  GameSettings,
  GraphicsQuality,
} from '../types/game';
import { EldoriaButton, EldoriaDialogFrame } from './MenuThemePrimitives';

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
  <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#050912]/72 backdrop-blur-[3px]">
    <EldoriaDialogFrame
      ariaLabel="Jogo Pausado"
      title="PAUSADO"
      subtitle="Sua jornada por Eldoria está em espera"
      maxWidthClass="max-w-sm"
    >
      <div className="flex flex-col gap-3">
        <EldoriaButton
          variant="ember"
          size="lg"
          ornateFlares
          onClick={onResume}
          className="w-full"
        >
          <span className="inline-flex items-center gap-2">
            <Play className="h-4 w-4 fill-current" />
            Continuar
          </span>
        </EldoriaButton>
        <EldoriaButton variant="frost" size="md" onClick={onSave} className="w-full">
          <Save className="h-4 w-4 text-[#b7e2fa]" />
          <span>Salvar Progresso</span>
        </EldoriaButton>
        <EldoriaButton variant="slate" size="md" onClick={onOpenSettings} className="w-full">
          <Settings className="h-4 w-4 text-[#d6e7f7]" />
          <span>Configurações</span>
        </EldoriaButton>
        <EldoriaButton variant="slate" size="md" onClick={onReturnTitle} className="w-full text-[#cbd8e6]">
          <Home className="h-4 w-4 text-[#aec3d8]" />
          <span>Voltar ao Menu Inicial</span>
        </EldoriaButton>
      </div>
    </EldoriaDialogFrame>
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
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040710]/82 backdrop-blur-[4px]">
    <EldoriaDialogFrame
      ariaLabel={victory ? 'Capítulo 1 Concluído' : 'Derrota'}
      title={victory ? 'CAPÍTULO 1 CONCLUÍDO' : 'DEOOR CAIU EM COMBATE'}
      maxWidthClass="max-w-md"
    >
      <p className="text-center text-sm leading-relaxed text-[#d1deeb]">
        {victory
          ? 'A visão dos Sete Núcleos Primordiais ecoou em Eldoria. O Stand Vazio Carmesim agora responde ao seu chamado — e as demais regiões aguardam sua exploração!'
          : 'A energia do Vazio superou sua resistência. Recupere suas forças em Eldoria e ajuste seus equipamentos e atributos.'}
      </p>

      <div className="grid grid-cols-3 gap-2 rounded-md border border-[#7297b8]/38 bg-[#101c2d]/82 p-3 text-center font-mono-num">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-[#9db8d4]">Nível</div>
          <div className="mt-0.5 text-lg font-bold text-[#f4f8fc]">{summary.level}</div>
        </div>
        <div className="border-x border-[#7297b8]/28">
          <div className="text-[11px] uppercase tracking-wider text-[#9db8d4]">Inimigos</div>
          <div className="mt-0.5 text-lg font-bold text-[#f4f8fc]">{summary.kills}</div>
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-wider text-[#9db8d4]">Moedas</div>
          <div className="mt-0.5 text-lg font-bold text-[#f3cb84]">{summary.coins}</div>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <EldoriaButton
          variant="ember"
          size="lg"
          ornateFlares
          data-start="true"
          onClick={onAction}
          className="w-full"
        >
          {victory ? 'Continuar Explorando Eldoria' : 'Tentar Novamente'}
        </EldoriaButton>
        <EldoriaButton variant="frost" size="md" onClick={onReturnTitle} className="w-full">
          Menu Inicial
        </EldoriaButton>
      </div>
    </EldoriaDialogFrame>
  </div>
);

interface SettingsModalProps {
  settings: GameSettings;
  onUpdate: (next: GameSettings) => void;
  onRestartGraphics?: () => void;
  onClose: () => void;
}

type SettingsTab = 'general' | 'controls' | 'audio';

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdate,
  onRestartGraphics,
  onClose,
}) => {
  const currentDeviceMode = settings.deviceMode ?? 'auto';
  const [activeTab, setActiveTab] = React.useState<SettingsTab>('general');
  const [gfxResetNotice, setGfxResetNotice] = React.useState(false);
  const [listeningAction, setListeningAction] = React.useState<ControlActionId | null>(null);

  const keybinds = React.useMemo(() => resolveKeybinds(settings), [settings]);
  const audioMix = React.useMemo(() => normalizeAudioMix(settings.audioMix), [settings.audioMix]);
  const sensitivity = clampMouseSensitivity(settings.mouseSensitivity);

  React.useEffect(() => {
    if (!listeningAction) return;

    const finishBind = (code: string) => {
      onUpdate({
        ...settings,
        keybinds: assignKeybind(keybinds, listeningAction, code),
      });
      setListeningAction(null);
    };

    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setListeningAction(null);
        return;
      }
      finishBind(e.code);
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 0 || e.button === 1 || e.button === 2) {
        const target = e.target as HTMLElement | null;
        if (target?.closest('[data-keybind-cancel="true"]')) return;
        e.preventDefault();
        e.stopPropagation();
        finishBind(`Mouse${e.button}`);
      }
    };

    const onCtx = (e: MouseEvent) => e.preventDefault();

    window.addEventListener('keydown', onKey, true);
    window.addEventListener('mousedown', onMouseDown, true);
    window.addEventListener('contextmenu', onCtx, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('mousedown', onMouseDown, true);
      window.removeEventListener('contextmenu', onCtx, true);
    };
  }, [listeningAction, keybinds, onUpdate, settings]);

  const updateAudioChannel = (channel: keyof AudioMixSettings, value: number) => {
    const nextMix: AudioMixSettings = { ...audioMix, [channel]: value };
    onUpdate({
      ...settings,
      audioMix: nextMix,
      muted: channel === 'master' && value > 0.01 ? false : settings.muted,
    });
  };

  const controlGroups: Array<'Movimento' | 'Combate' | 'Habilidades' | 'Menus'> = [
    'Movimento',
    'Combate',
    'Habilidades',
    'Menus',
  ];

  const tabBtnCls = (id: SettingsTab) =>
    `flex-1 whitespace-nowrap rounded-md border px-3 py-2 text-[11px] sm:text-xs font-bold uppercase tracking-[0.08em] transition-all cursor-pointer ${
      activeTab === id
        ? 'border-[#f0be73] bg-gradient-to-b from-[#964227]/90 to-[#5e231c]/95 text-[#fff4e0] shadow-[0_0_12px_rgba(240,180,96,0.28)]'
        : 'border-[#6b8eab]/38 bg-[#0b1422]/80 text-[#b4c8dc] hover:border-[#9bc6eb]/65 hover:text-white'
    }`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050912]/78 backdrop-blur-[4px]">
      <EldoriaDialogFrame
        ariaLabel="Configurações"
        title="CONFIGURAÇÕES"
        subtitle="Geral, teclado e mouse e mixer de som"
        maxWidthClass="max-w-xl"
      >
        {/* Tab Bar */}
        <div className="flex items-center gap-1.5" role="tablist" aria-label="Abas de configurações">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'general'}
            data-testid="settings-tab-general"
            onClick={() => {
              setListeningAction(null);
              setActiveTab('general');
            }}
            className={tabBtnCls('general')}
          >
            Geral
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'controls'}
            data-testid="settings-tab-controls"
            onClick={() => setActiveTab('controls')}
            className={tabBtnCls('controls')}
          >
            Teclado &amp; Mouse
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'audio'}
            data-testid="settings-tab-audio"
            onClick={() => {
              setListeningAction(null);
              setActiveTab('audio');
            }}
            className={tabBtnCls('audio')}
          >
            Som
          </button>
        </div>

        <div className="rpg-scroll max-h-[56vh] overflow-y-auto space-y-2.5 pr-1 text-sm">
          {activeTab === 'general' && (
            <>
              {/* Device Mode */}
              <div className="rounded-md border border-[#7297b8]/38 bg-[#101c2d]/82 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-[#e9f2fa]">Modo de Controle</span>
                  <span className="text-[11px] font-semibold tracking-wide text-[#f2c679]">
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
                    className={`py-2 px-2 rounded border text-xs font-semibold tracking-wide transition-colors cursor-pointer ${
                      currentDeviceMode === 'auto'
                        ? 'border-[#f0be73] bg-gradient-to-b from-[#964227]/85 to-[#5e231c]/90 text-[#fff3df] shadow-[0_0_12px_rgba(240,180,96,0.28)]'
                        : 'border-[#6b8eab]/38 bg-[#0b1422]/85 text-[#bdd0e3] hover:border-[#9bc6eb]/65 hover:text-white'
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
                    className={`py-2 px-2 rounded border text-xs font-semibold tracking-wide transition-colors cursor-pointer ${
                      currentDeviceMode === 'pc'
                        ? 'border-[#8bcbf0] bg-gradient-to-b from-[#2f5f82]/90 to-[#19354d]/95 text-[#eaf7ff] shadow-[0_0_12px_rgba(125,211,252,0.28)]'
                        : 'border-[#6b8eab]/38 bg-[#0b1422]/85 text-[#bdd0e3] hover:border-[#9bc6eb]/65 hover:text-white'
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
                    className={`py-2 px-2 rounded border text-xs font-semibold tracking-wide transition-colors cursor-pointer ${
                      currentDeviceMode === 'mobile'
                        ? 'border-[#6fd6ab] bg-gradient-to-b from-[#1f624d]/90 to-[#113b2f]/95 text-[#e6fff4] shadow-[0_0_12px_rgba(110,231,183,0.25)]'
                        : 'border-[#6b8eab]/38 bg-[#0b1422]/85 text-[#bdd0e3] hover:border-[#9bc6eb]/65 hover:text-white'
                    }`}
                  >
                    Modo Mobile
                  </button>
                </div>
                <p className="text-[11px] leading-snug text-[#9cb6cf]">
                  No Modo PC usa teclado e mira precisa do mouse; no Modo Mobile ativa analógico 360° e botões táteis.
                </p>
              </div>

              {/* Touch Controls */}
              <div className="flex items-center justify-between gap-2 rounded-md border border-[#7297b8]/38 bg-[#101c2d]/82 p-3">
                <span className="text-[#e6eff7]">Controles Touch</span>
                <select
                  value={settings.showTouchControls}
                  onChange={(e) =>
                    onUpdate({
                      ...settings,
                      showTouchControls: e.target.value as GameSettings['showTouchControls'],
                    })
                  }
                  className="rounded border border-[#7ba5c9]/45 bg-[#0a1320] px-2.5 py-1.5 text-xs text-[#e8f2fc] focus:outline-none focus:border-[#f0be73]"
                >
                  <option value="auto">Automático</option>
                  <option value="always">Sempre Mostrar</option>
                  <option value="off">Ocultar</option>
                </select>
              </div>

              {/* Camera Perspective */}
              <div className="flex items-center justify-between gap-2 rounded-md border border-[#7297b8]/38 bg-[#101c2d]/82 p-3">
                <span className="text-[#e6eff7]">Perspectiva</span>
                <select
                  value={normalizeCameraMode(settings.cameraMode)}
                  onChange={(e) =>
                    onUpdate({
                      ...settings,
                      cameraMode: e.target.value as CameraPerspectiveMode,
                    })
                  }
                  className="rounded border border-[#7ba5c9]/45 bg-[#0a1320] px-2.5 py-1.5 text-xs text-[#e8f2fc] focus:outline-none focus:border-[#f0be73]"
                >
                  <option value="third_person">3ª Pessoa (Padrão)</option>
                  <option value="first_person">1ª Pessoa</option>
                </select>
              </div>

              {/* 3D Quality */}
              <div className="flex items-center justify-between gap-2 rounded-md border border-[#7297b8]/38 bg-[#101c2d]/82 p-3">
                <span className="text-[#e6eff7]">Qualidade Gráfica 3D</span>
                <select
                  data-testid="settings-graphics-quality"
                  value={settings.graphicsQuality ?? 'auto'}
                  onChange={(e) =>
                    onUpdate({
                      ...settings,
                      graphicsQuality: e.target.value as GraphicsQuality,
                    })
                  }
                  className="rounded border border-[#7ba5c9]/45 bg-[#0a1320] px-2.5 py-1.5 text-xs text-[#e8f2fc] focus:outline-none focus:border-[#f0be73]"
                >
                  <option value="auto">Automática</option>
                  <option value="high">Alta (Sombras &amp; Detalhes)</option>
                  <option value="medium">Média (Equilibrada)</option>
                  <option value="low">Leve (Desempenho)</option>
                </select>
              </div>

              {/* Camera Shake */}
              <label className="flex items-center justify-between rounded-md border border-[#7297b8]/38 bg-[#101c2d]/82 p-3 cursor-pointer transition-colors hover:border-[#9bc6eb]/60">
                <span className="text-[#e6eff7]">Tremor de Câmera em Impactos</span>
                <input
                  type="checkbox"
                  checked={settings.cameraShake}
                  onChange={(e) => onUpdate({ ...settings, cameraShake: e.target.checked })}
                  className="h-4 w-4 accent-[#c84b2e] cursor-pointer"
                />
              </label>

              {/* Damage Numbers */}
              <label className="flex items-center justify-between rounded-md border border-[#7297b8]/38 bg-[#101c2d]/82 p-3 cursor-pointer transition-colors hover:border-[#9bc6eb]/60">
                <span className="text-[#e6eff7]">Números de Dano</span>
                <input
                  type="checkbox"
                  checked={settings.showDamageNumbers}
                  onChange={(e) => onUpdate({ ...settings, showDamageNumbers: e.target.checked })}
                  className="h-4 w-4 accent-[#c84b2e] cursor-pointer"
                />
              </label>

              {/* Graphics Reset */}
              {onRestartGraphics && (
                <div className="rounded-md border border-[#7297b8]/38 bg-[#101c2d]/82 p-3 space-y-2">
                  <EldoriaButton
                    variant="frost"
                    size="sm"
                    data-testid="settings-restart-graphics"
                    onClick={() => {
                      onRestartGraphics();
                      setGfxResetNotice(true);
                      window.setTimeout(() => setGfxResetNotice(false), 3200);
                    }}
                    className="w-full py-2.5"
                  >
                    <RefreshCw className="h-3.5 w-3.5 shrink-0 text-[#a8dcf7]" />
                    <span>Reiniciar Vídeo 3D</span>
                  </EldoriaButton>
                  <p className="text-center text-[11px] leading-snug text-[#9cb6cf]">
                    {gfxResetNotice
                      ? 'Memória gráfica reiniciada. Suas configurações foram mantidas.'
                      : 'Limpa a memória gráfica sem perder suas configurações.'}
                  </p>
                </div>
              )}
            </>
          )}

          {activeTab === 'controls' && (
            <div className="space-y-3">
              {/* Mouse Sensitivity */}
              <div className="rounded-md border border-[#7297b8]/38 bg-[#101c2d]/82 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-[#e9f2fa]">Sensibilidade do Mouse</span>
                  <span
                    data-testid="settings-mouse-sens-value"
                    className="rounded border border-[#8bcbf0]/40 bg-[#0b1422] px-2 py-0.5 font-mono-num text-xs font-bold text-[#9fd7f8]"
                  >
                    {sensitivity.toFixed(2)}×
                  </span>
                </div>
                <input
                  type="range"
                  data-testid="settings-mouse-sensitivity"
                  min={0.2}
                  max={3.0}
                  step={0.05}
                  value={sensitivity}
                  onChange={(e) =>
                    onUpdate({
                      ...settings,
                      mouseSensitivity: clampMouseSensitivity(Number(e.target.value)),
                    })
                  }
                  className="w-full accent-[#e38b47] cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-[#8da8c4]">
                  <span>Suave (0.2×)</span>
                  <span>Padrão (1.0×)</span>
                  <span>Rápida (3.0×)</span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 px-0.5">
                <p className="text-[11px] text-[#9cb6cf]">
                  {listeningAction
                    ? 'Pressione qualquer tecla ou botão do mouse (Esc para cancelar)...'
                    : 'Clique em uma tecla para redefinir. Aceita teclado e LMB/RMB.'}
                </p>
                <button
                  type="button"
                  data-testid="settings-reset-keybinds"
                  data-keybind-cancel="true"
                  onClick={() => {
                    setListeningAction(null);
                    onUpdate({
                      ...settings,
                      keybinds: { ...DEFAULT_KEYBINDS },
                      mouseSensitivity: DEFAULT_MOUSE_SENSITIVITY,
                    });
                  }}
                  className="shrink-0 rounded border border-[#82bce6]/45 bg-[#122238] px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#b7e2fa] hover:border-[#f0be73] hover:text-[#ffe8c2] cursor-pointer"
                >
                  Restaurar
                </button>
              </div>

              {controlGroups.map((group) => (
                <div
                  key={group}
                  className="rounded-md border border-[#7297b8]/38 bg-[#101c2d]/82 p-2.5 space-y-1.5"
                >
                  <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#f2c679] px-1">
                    {group}
                  </div>
                  <div className="space-y-1">
                    {CONTROL_ACTIONS.filter((a) => a.group === group).map((act) => {
                      const isListening = listeningAction === act.id;
                      return (
                        <div
                          key={act.id}
                          className="flex items-center justify-between gap-2 rounded bg-[#0a1320]/70 px-2.5 py-1.5"
                        >
                          <span className="text-xs text-[#dce9f6]">{act.label}</span>
                          <button
                            type="button"
                            data-testid={`keybind-${act.id}`}
                            data-keybind-cancel="true"
                            onClick={() => setListeningAction(isListening ? null : act.id)}
                            className={`min-w-[74px] rounded border px-2.5 py-1 font-mono-num text-[11px] font-bold tracking-wide transition-colors cursor-pointer ${
                              isListening
                                ? 'animate-pulse border-[#f5c878] bg-[#7c351e] text-[#fff6e0] shadow-[0_0_12px_rgba(245,200,120,0.45)]'
                                : 'border-[#7297b8]/55 bg-[#122036] text-[#cfe8fc] hover:border-[#f0be73] hover:text-white'
                            }`}
                          >
                            {isListening ? 'Tecla...' : formatKeyCodeLabel(keybinds[act.id])}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'audio' && (
            <div className="space-y-2.5">
              {/* Quick Mute Toggle */}
              <label className="flex items-center justify-between rounded-md border border-[#7297b8]/38 bg-[#101c2d]/82 p-3 cursor-pointer transition-colors hover:border-[#9bc6eb]/60">
                <span className="inline-flex items-center gap-2 text-[#e6eff7] font-medium">
                  {settings.muted ? (
                    <VolumeX className="h-4 w-4 text-[#9db8d4]" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-[#f0c47a]" />
                  )}
                  Áudio do Jogo Ativado
                </span>
                <input
                  type="checkbox"
                  checked={!settings.muted}
                  onChange={(e) => onUpdate({ ...settings, muted: !e.target.checked })}
                  className="h-4 w-4 accent-[#c84b2e] cursor-pointer"
                />
              </label>

              {(
                [
                  { id: 'master', label: 'Volume Geral', desc: 'Controla todo o som do jogo' },
                  { id: 'sfx', label: 'Efeitos Sonoros', desc: 'Golpes, impactos, habilidades e passos' },
                  { id: 'music', label: 'Música / Trilha', desc: 'Temas da vila, campos e batalhas' },
                  { id: 'ambient', label: 'Ambiente', desc: 'Brisa, vento e chuva dinâmica' },
                  { id: 'voice', label: 'Vozes e Diálogos', desc: 'Falas de NPCs e invocação de Stand' },
                ] as Array<{ id: keyof AudioMixSettings; label: string; desc: string }>
              ).map((ch) => {
                const pct = Math.round(audioMix[ch.id] * 100);
                return (
                  <div
                    key={ch.id}
                    className="rounded-md border border-[#7297b8]/38 bg-[#101c2d]/82 p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs sm:text-sm font-medium text-[#e9f2fa]">{ch.label}</div>
                        <div className="text-[10px] text-[#94aec8]">{ch.desc}</div>
                      </div>
                      <span className="min-w-[44px] text-right font-mono-num text-xs font-bold text-[#f4c97d]">
                        {pct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      data-testid={`settings-volume-${ch.id}`}
                      min={0}
                      max={100}
                      step={1}
                      value={pct}
                      disabled={settings.muted && ch.id !== 'master'}
                      onChange={(e) => updateAudioChannel(ch.id, Number(e.target.value) / 100)}
                      className="w-full accent-[#e38b47] disabled:opacity-40 cursor-pointer"
                    />
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() =>
                  onUpdate({
                    ...settings,
                    muted: false,
                    audioMix: { ...DEFAULT_AUDIO_MIX },
                  })
                }
                className="w-full rounded-md border border-[#7297b8]/42 bg-[#0e1929] py-2 text-[11px] font-semibold uppercase tracking-wider text-[#b7d6f0] hover:border-[#f0be73] hover:text-white cursor-pointer"
              >
                Restaurar Volumes Padrão
              </button>
            </div>
          )}
        </div>

        <EldoriaButton
          variant="ember"
          size="md"
          ornateFlares
          onClick={onClose}
          className="w-full"
        >
          Fechar
        </EldoriaButton>
      </EldoriaDialogFrame>
    </div>
  );
};

export const CreditsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050912]/78 backdrop-blur-[4px]">
    <EldoriaDialogFrame
      ariaLabel="Créditos"
      title="CRÉDITOS"
      subtitle="ANIME LEGENDS — Crônicas de Eldoria"
      maxWidthClass="max-w-md"
    >
      <div className="space-y-3 rounded-md border border-[#7297b8]/38 bg-[#101c2d]/82 p-4 text-sm leading-relaxed text-[#d4e2f0]">
        <p>
          <strong className="text-[#f2c87e]">Universo:</strong> Crônicas de Eldoria — Capítulo 1: O Despertar da Ruptura.
        </p>
        <p>
          <strong className="text-[#f2c87e]">Personagens:</strong> Deoor, Lyra, Borin, Eron e o Guardião Corrompido.
        </p>
        <p>
          <strong className="text-[#f2c87e]">Tecnologia:</strong> Phaser 4 + Three.js + React + TypeScript + Web Audio API.
        </p>
      </div>
      <EldoriaButton variant="ember" size="md" ornateFlares onClick={onClose} className="w-full">
        Voltar
      </EldoriaButton>
    </EldoriaDialogFrame>
  </div>
);
