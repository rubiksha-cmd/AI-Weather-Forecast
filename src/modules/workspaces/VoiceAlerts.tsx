import { useMemo, useState } from 'react';
import { Badge, EmptyHint, Panel, SimBadge } from '../../components/ui';
import { Copy, Download, Play, Square } from 'lucide-react';

const LANGS = [
  { code: 'en-IN', label: 'English', voiceHint: 'English (India)' },
  { code: 'ta-IN', label: 'தமிழ் Tamil', voiceHint: 'Tamil' },
  { code: 'hi-IN', label: 'हिन्दी Hindi', voiceHint: 'Hindi' },
  { code: 'te-IN', label: 'తెలుగు Telugu', voiceHint: 'Telugu' },
  { code: 'or-IN', label: 'ଓଡ଼ିଆ Odia', voiceHint: 'Oriya' },
  { code: 'bn-IN', label: 'বাংলা Bengali', voiceHint: 'Bengali' },
  { code: 'mr-IN', label: 'मराठी Marathi', voiceHint: 'Marathi' },
  { code: 'gu-IN', label: 'ગુજરાતી Gujarati', voiceHint: 'Gujarati' },
];

const TEMPLATES: Record<string, (ctx: { zone: string; hours: number; wind: number; surge: string }) => string> = {
  'en-IN': (c) => `Cyclone alert for ${c.zone}. Wind speeds of ${c.wind} knots expected. Landfall within ${c.hours} hours. Storm surge of ${c.surge} possible. Move to cyclone shelters immediately. Follow official instructions.`,
  'ta-IN': (c) => `${c.zone} பகுதிக்கு புயல் எச்சரிக்கை. ${c.wind} கட்டா காற்று வீசும் என்று எதிர்பார்க்கப்படுகிறது. ${c.hours} மணி நேரத்தில் கரையை கடக்கும். ${c.surge} அலை ஏற்பட வாய்ப்பு. உடனடியாக புயல் தங்குமிடங்களுக்கு செல்லுங்கள்.`,
  'hi-IN': (c) => `${c.zone} के लिए चक्रवात चेतावनी। ${c.wind} knots की हवाएं अपेक्षित हैं। ${c.hours} घंटों में तटीय टकराव। ${c.surge} तूफानी लहर संभव। तुरंत चक्रवात आश्रयों में जाएं।`,
  'te-IN': (c) => `${c.zone} ప్రాంతానికి తుఫాను హెచ్చరిక. ${c.wind} knots గాలులు ఎదురవుతాయి. ${c.hours} గంటల్లో తీరం దాటుతుంది. ${c.surge} పొంగిపొరలు సాధ్యం. వెంటనే తుఫాను షెల్టర్లకు వెళ్లండి.`,
  'or-IN': (c) => `${c.zone} ପାଇଁ ଘୂର୍ଣ୍ଣିଝଡ଼ ଚେତାବନୀ। ${c.wind} knots ପବନ ଅପେକ୍ଷିତ। ${c.hours} ଘଣ୍ଟା ମଧ୍ୟରେ ଭୂମିପતન। ${c.surge} ଷ୍ଟର୍ମ ସର୍ଜ ସମ୍ଭବ। ତୁରନ୍ତ ଆଶ୍ରୟ ଶିବିରକୁ ଯାଆନ୍ତୁ।`,
  'bn-IN': (c) => `${c.zone} এর জন্য ঘূর্ণিঝড় সতর্কতা। ${c.wind} knots বাতাস প্রত্যাশিত। ${c.hours} ঘণ্টার মধ্যে ল্যান্ডফল। ${c.surge} স্টর্ম সার্জ সম্ভব। এখনই আশ্রয়কেন্দ্রে যান।`,
  'mr-IN': (c) => `${c.zone} साठी चक्रीवादळाची इशारा. ${c.wind} knots वाऱ्याचा वेग अपेक्षित. ${c.hours} तासांत जमिनीवर धडक. ${c.surge} वादळी लाटा शक्य. तात्काळ निवारण केंद्रात जा.`,
  'gu-IN': (c) => `${c.zone} માટે ચક્રીવાતની ચેતવણી. ${c.wind} knots પવનની આશા. ${c.hours} કલાકમાં દરિયાકાંઠે અથડામણ. ${c.surge} તોફાની લહેર શક્ય. તરત જ આશરો કેન્દ્રે જાઓ.`,
};

export default function VoiceAlerts() {
  const [lang, setLang] = useState('en-IN');
  const [zone, setZone] = useState('Ongole–Bapatla coastal belt');
  const [hours, setHours] = useState(36);
  const [wind, setWind] = useState(115);
  const [surge, setSurge] = useState('4–6 meter');
  const [speaking, setSpeaking] = useState(false);
  const [status, setStatus] = useState<'idle' | 'playing' | 'done' | 'unsupported' | 'error'>('idle');
  const [voicesReady, setVoicesReady] = useState(false);

  const speech = useMemo(() => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null), []);

  useMemo(() => {
    if (speech) {
      const check = () => setVoicesReady(speech.getVoices().length > 0);
      check();
      speech.onvoiceschanged = check;
    }
  }, [speech]);

  const text = (TEMPLATES[lang] ?? TEMPLATES['en-IN'])({ zone, hours, wind, surge });
  const langLabel = LANGS.find((l) => l.code === lang)?.label ?? lang;

  const play = () => {
    if (!speech) {
      setStatus('unsupported');
      return;
    }
    speech.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = 0.95;
    const voices = speech.getVoices();
    const match = voices.find((v) => v.lang === lang) ?? voices.find((v) => v.lang.startsWith(lang.slice(0, 2)));
    if (match) u.voice = match;
    u.onend = () => {
      setSpeaking(false);
      setStatus('done');
    };
    u.onerror = () => {
      setSpeaking(false);
      setStatus('error');
    };
    setSpeaking(true);
    setStatus('playing');
    speech.speak(u);
  };

  const stop = () => {
    speech?.cancel();
    setSpeaking(false);
    setStatus('idle');
  };

  const download = () => {
    const blob = new Blob([`[${langLabel}] ${text}`], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `korak-advisory-${lang}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[360px_1fr]">
      <div className="flex flex-col gap-4">
        <Panel title="Advisory Generator" subtitle="Compose the message, pick the language, broadcast" right={<SimBadge />}>
          <label className="mb-1 block text-[10px] uppercase tracking-widest text-slate-500">Zone</label>
          <input value={zone} onChange={(e) => setZone(e.target.value)} className="mb-3 w-full rounded-lg border border-violet-500/25 bg-obsidian-900 px-3 py-2 text-xs text-slate-200 outline-none focus:border-violet-500/50" />
          <div className="mb-3 grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[10px] uppercase tracking-widest text-slate-500">Lead time (h)</label>
              <input type="number" value={hours} onChange={(e) => setHours(Number(e.target.value))} className="w-full rounded-lg border border-violet-500/25 bg-obsidian-900 px-3 py-2 font-mono text-xs text-slate-200 outline-none focus:border-violet-500/50" />
            </div>
            <div>
              <label className="mb-1 block text-[10px] uppercase tracking-widest text-slate-500">Wind (kt)</label>
              <input type="number" value={wind} onChange={(e) => setWind(Number(e.target.value))} className="w-full rounded-lg border border-violet-500/25 bg-obsidian-900 px-3 py-2 font-mono text-xs text-slate-200 outline-none focus:border-violet-500/50" />
            </div>
          </div>
          <label className="mb-1 block text-[10px] uppercase tracking-widest text-slate-500">Expected surge</label>
          <select value={surge} onChange={(e) => setSurge(e.target.value)} className="mb-3 w-full cursor-pointer rounded-lg border border-violet-500/25 bg-obsidian-900 px-3 py-2 text-xs text-slate-200 outline-none">
            {['1–2 meter', '2–4 meter', '4–6 meter', '6–8 meter'].map((s) => <option key={s}>{s}</option>)}
          </select>
          <label className="mb-1 block text-[10px] uppercase tracking-widest text-slate-500">Language ({LANGS.length} supported)</label>
          <div className="flex flex-wrap gap-1.5">
            {LANGS.map((l) => (
              <button
                key={l.code}
                onClick={() => setLang(l.code)}
                className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${lang === l.code ? 'border-violet-500/50 bg-violet-500/20 text-violet-200' : 'border-slate-600/40 text-slate-400 hover:text-slate-200'}`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </Panel>
      </div>

      <div className="flex flex-col gap-4">
        <Panel
          title={`Voice Alert — ${langLabel}`}
          right={
            <div className="flex gap-2">
              {!speaking ? (
                <button onClick={play} className="flex items-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-500/15 px-3 py-1.5 text-[11px] font-medium text-violet-200 hover:bg-violet-500/25">
                  <Play size={12} /> Play
                </button>
              ) : (
                <button onClick={stop} className="flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-[11px] font-medium text-rose-200 hover:bg-rose-500/25">
                  <Square size={12} /> Stop
                </button>
              )}
              <button onClick={() => navigator.clipboard?.writeText(text)} className="flex items-center gap-1.5 rounded-lg border border-slate-600/40 px-3 py-1.5 text-[11px] text-slate-300 hover:text-slate-100">
                <Copy size={12} /> Copy
              </button>
              <button onClick={download} className="flex items-center gap-1.5 rounded-lg border border-slate-600/40 px-3 py-1.5 text-[11px] text-slate-300 hover:text-slate-100">
                <Download size={12} /> Export
              </button>
            </div>
          }
        >
          <div className="rounded-lg border border-violet-500/20 bg-obsidian-900/60 p-4 text-sm leading-relaxed text-slate-200">{text}</div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge tone={status === 'playing' ? 'green' : status === 'done' ? 'violet' : status === 'error' ? 'red' : 'slate'}>
              {status === 'playing' && <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-emerald-400" />}
              {speaking ? 'Speaking now' : status === 'done' ? 'Playback finished' : status === 'unsupported' ? 'Speech API unavailable in this browser' : status === 'error' ? 'Playback error — voice missing for language' : 'Ready'}
            </Badge>
            <Badge tone={voicesReady ? 'green' : 'amber'}>{voicesReady ? `${speech?.getVoices().length ?? 0} system voices detected` : 'Voice list loading…'}</Badge>
            <Badge tone="cyan">Fallback: exported text feedable to IVR / VHF broadcast</Badge>
          </div>
        </Panel>

        {status === 'unsupported' && (
          <EmptyHint>
            This browser does not expose the Web Speech API. Copy or export the advisory text instead — it is formatted for direct IVR and marine-VHF broadcast.
          </EmptyHint>
        )}

        <Panel title="Broadcast Checklist" subtitle="Recommended sequencing for the active zone">
          <ol className="space-y-2 text-[11px] text-slate-300">
            {['Generate English master copy and verify numbers against the latest bulletin', 'Render Tamil, Telugu and Hindi versions for district-level loudspeaker rounds', 'Push Odia / Bengali / Marathi / Gujarati feeds to state control rooms', 'File exported text to IVR dialer and VHF marine channels 16/21', 'Log dispatch in the Alert Delivery Tracking workspace'].map((s, i) => (
              <li key={i} className="flex items-start gap-2.5 rounded-lg border border-violet-500/10 bg-obsidian-900/50 px-3 py-2">
                <span className="font-mono text-violet-400">{i + 1}.</span> {s}
              </li>
            ))}
          </ol>
        </Panel>
      </div>
    </div>
  );
}
