/* ---------------- WebAudio synth SFX (no assets) ---------------- */
export const SFX = {
  ctx:null, enabled:true,
  ensure(){ if(!this.ctx){ try{ this.ctx = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} }
            if(this.ctx && this.ctx.state==="suspended") this.ctx.resume(); },
  tone(freq, dur=0.12, type="sine", vol=0.16, slideTo=null, delay=0){
    if(!this.enabled) return; this.ensure(); if(!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if(slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0+dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0+0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0+dur);
    o.connect(g).connect(this.ctx.destination); o.start(t0); o.stop(t0+dur+0.05);
  },
  step(){ this.tone(210+Math.random()*40, .05, "triangle", .045); },
  bump(){ this.tone(110, .09, "square", .05, 70); },
  star(n){ const base=[880,1046,1318,1568,2093][Math.min(n,4)]; this.tone(base,.16,"sine",.16); this.tone(base*2,.2,"sine",.07,null,.05); },
  key(){ [659,880,1318].forEach((f,i)=>this.tone(f,.18,"triangle",.15,null,i*.09)); },
  locked(){ this.tone(196,.16,"square",.08,147); this.tone(147,.2,"square",.08,98,.1); },
  hint(){ this.tone(523,.25,"sine",.1,1046); },
  win(){ [523,659,784,1046,1318,1568].forEach((f,i)=>this.tone(f,.34,"triangle",.16,null,i*.11)); },
  click(){ this.tone(660,.06,"triangle",.08); }
};
