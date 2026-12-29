import React from 'react';
import { DialogueChoice, DialogueNode } from '../types/game';

interface DialogueModalProps {
  node: DialogueNode;
  onChoice: (choice: DialogueChoice) => void;
  onClose: () => void;
}

export const DialogueModal: React.FC<DialogueModalProps> = ({ node, onChoice, onClose }) => {
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center p-4 sm:p-6 bg-black/50">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Diálogo com ${node.speaker}`}
        className="w-full max-w-3xl rounded-lg border-2 border-amber-500/65 bg-[#121522] shadow-2xl ring-1 ring-inset ring-amber-200/20 overflow-hidden"
      >
        <div className="flex flex-col sm:flex-row gap-4 p-4 sm:p-5">
          {/* Character Portrait */}
          <div className="flex sm:flex-col items-center gap-3 shrink-0">
            <div className="h-24 w-24 sm:h-28 sm:w-28 overflow-hidden rounded-md border-2 border-amber-400/75 bg-slate-900 shadow-inner">
              <img
                src={node.portraitUrl}
                alt={node.speaker}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="sm:text-center">
              <div className="text-base font-bold text-slate-100 font-display">{node.speaker}</div>
              <div className="text-xs text-amber-300">{node.speakerRole}</div>
            </div>
          </div>

          {/* Dialogue Prose & Choices */}
          <div className="flex-1 flex flex-col justify-between gap-4">
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed">{node.text}</p>

            <div className="flex flex-col gap-2 pt-2 border-t border-slate-800">
              {node.choices.map((choice, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onChoice(choice)}
                  className={`px-4 py-2.5 rounded-md text-left text-sm font-medium transition-colors cursor-pointer ${
                    idx === 0
                      ? 'bg-red-600 hover:bg-red-500 text-white'
                      : 'bg-slate-800/90 hover:bg-slate-700 text-slate-100 border border-slate-700'
                  }`}
                >
                  {choice.label}
                </button>
              ))}
              <button
                type="button"
                onClick={onClose}
                className="self-end text-xs text-slate-400 hover:text-slate-200 px-2 py-1 cursor-pointer"
              >
                Fechar [Esc]
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
