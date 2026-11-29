import React from 'react';
import { LogIn, Sparkles, MapPin, Flame, ArrowRight, Flag } from 'lucide-react';

interface AppRoadmapPathProps {
  onStepLogin: () => void;
  onStepProfile: () => void;
  onStepMap: () => void;
  onStepStreak: () => void;
}

export const AppRoadmapPath: React.FC<AppRoadmapPathProps> = ({
  onStepLogin,
  onStepProfile,
  onStepMap,
  onStepStreak,
}) => {
  const steps = [
    {
      num: '01',
      title: 'Sign In / Sign Up',
      desc: 'Masuk cepat via Google atau daftar manual sebagai Peserta atau Panitia.',
      icon: LogIn,
      color: '#377EC0',
      bg: '#E8F5FA',
      onClick: onStepLogin,
    },
    {
      num: '02',
      title: 'Kustom Avatar Kamar',
      desc: 'Racik wajah, rambut, baju & aksesoris lucu lalu pasang jadi icon.',
      icon: Sparkles,
      color: '#12BAAA',
      bg: '#E6F9F7',
      onClick: onStepProfile,
    },
    {
      num: '03',
      title: 'Peta Event Real-time',
      desc: 'Pantau lokasi GPS, jadwal acara & bergabung ke tim panitia.',
      icon: MapPin,
      color: '#F7891F',
      bg: '#FFF4E5',
      onClick: onStepMap,
    },
    {
      num: '04',
      title: 'Streak & Quest Seru',
      desc: 'Nyalakan api panitia, mainkan game EVORA Quest & unduh sertifikat.',
      icon: Flame,
      color: '#F04F52',
      bg: '#FDECEC',
      onClick: onStepStreak,
    },
  ];

  return (
    <section id="alur-kerja" className="py-10 md:py-14">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white/95 rounded-[34px] p-6 sm:p-10 pixel-card overflow-hidden relative">
          <div className="text-center max-w-xl mx-auto mb-8 space-y-2">
            <p className="font-arcade text-[11px] tracking-widest uppercase text-[#377EC0]">
              Peta Jalan EVORA
            </p>
            <h2 className="font-pixel text-2xl sm:text-4xl text-[#0F2347] tracking-tight text-balance">
              Alur Aplikasi Step-by-Step
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-slate-500">
              Empat langkah sederhana untuk menjelajahi event, avatar studio, dan quest panitia.
            </p>
          </div>

          {/* Clean Winding Road Map Container */}
          <div className="relative rounded-[28px] bg-[#E8F5FA]/75 border border-[#9FD2D6]/60 p-5 sm:p-8">
            <svg
              viewBox="0 0 1000 180"
              className="hidden md:block absolute inset-x-6 top-1/2 -translate-y-1/2 w-[calc(100%-3rem)] h-32 pointer-events-none opacity-85"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M 60 110 C 200 15, 320 165, 500 90 C 680 15, 800 165, 940 70"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="30"
                strokeLinecap="round"
              />
              <path
                d="M 60 110 C 200 15, 320 165, 500 90 C 680 15, 800 165, 940 70"
                fill="none"
                stroke="#FBDF54"
                strokeWidth="18"
                strokeLinecap="round"
              />
              <path
                d="M 60 110 C 200 15, 320 165, 500 90 C 680 15, 800 165, 940 70"
                fill="none"
                stroke="#F7891F"
                strokeWidth="3"
                strokeDasharray="12 10"
                strokeLinecap="round"
              />
            </svg>

            <div
              className="md:hidden absolute left-10 top-10 bottom-10 w-2 bg-[#FBDF54] border-x-2 border-white rounded-full pointer-events-none"
              aria-hidden="true"
            />

            <div className="relative z-10 grid grid-cols-1 md:grid-cols-4 gap-4 sm:gap-5">
              {steps.map((step, idx) => {
                const Icon = step.icon;
                return (
                  <button
                    key={step.num}
                    type="button"
                    onClick={step.onClick}
                    className={`group text-left bg-white hover:-translate-y-1 rounded-3xl p-5 border border-[#9FD2D6]/60 hover:border-[#377EC0] shadow-md shadow-[#377EC0]/10 transition-all cursor-pointer flex md:flex-col items-center md:items-start gap-4 md:gap-3 ${
                      idx % 2 === 1 ? 'md:mt-6' : 'md:mb-6'
                    }`}
                  >
                    <div className="flex items-center justify-between w-auto md:w-full shrink-0">
                      <div
                        className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform"
                        style={{ backgroundColor: step.color }}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <span
                        className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-xl font-pixel text-xs"
                        style={{ backgroundColor: step.bg, color: step.color }}
                      >
                        {idx === 0 && <Flag className="w-3 h-3" />}
                        Pos {step.num}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <span
                        className="md:hidden text-[10px] font-extrabold uppercase tracking-wider"
                        style={{ color: step.color }}
                      >
                        Pos {step.num}
                      </span>
                      <h3 className="font-pixel text-base sm:text-lg text-[#0F2347] leading-snug">
                        {step.title}
                      </h3>
                      <p className="text-xs font-semibold text-slate-500 mt-1 leading-relaxed">
                        {step.desc}
                      </p>
                    </div>

                    <span
                      className="hidden md:inline-flex items-center gap-1 text-[11px] font-extrabold mt-auto"
                      style={{ color: step.color }}
                    >
                      Buka <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
