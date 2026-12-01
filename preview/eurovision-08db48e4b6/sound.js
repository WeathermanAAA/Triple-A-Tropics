(() => {
  'use strict';
  // Short, generated chimes: no network loads or broadcast ambience.
  const cues={
    small:[[0,659.25,.18],[.065,880,.23]],
    twelve:[[0,523.25,.24],[.075,659.25,.26],[.15,1046.5,.36]],
    public:[[0,587.33,.22],[.09,880,.32]],
    winner:[[0,523.25,.3],[.1,659.25,.3],[.2,783.99,.3],[.3,1046.5,.45]]
  };
  window.ESCSound=class {
    constructor(){
      this.context=null;this.enabled=false;this.epoch=0;
      this.sources=new Set();
      this.enabling=null;this.resuming=null;
    }
    enable(){
      if(this.enabled&&this.enabling?.epoch===this.epoch)return this.enabling.promise;
      try{this.context ||= new (window.AudioContext||window.webkitAudioContext)();}
      catch(error){return Promise.reject(error);}
      this.enabled=true;
      const request={epoch:this.epoch};
      const current=()=>this.enabled&&request.epoch===this.epoch;
      this.enabling=request;
      request.promise=(async()=>{
        try{
          this.resuming=Promise.resolve(this.context.resume());
          await this.resuming;
          return current();
        }catch(error){
          // A canceled resume must not turn off a newer playback session.
          if(!current())return false;
          this.disable();throw error;
        }finally{if(this.enabling===request)this.enabling=null;}
      })();
      return request.promise;
    }
    stop(){
      this.epoch++;
      for(const source of this.sources){
        try{source.stop();}catch{}
        source.onended();
      }
      this.sources.clear();
    }
    disable(){this.enabled=false;this.stop();}
    async play(theme,kind){
      if(!this.enabled)return;
      const epoch=this.epoch;
      const current=()=>this.enabled&&epoch===this.epoch;
      try{
        await this.resuming;
      }catch(error){if(!current())return;throw error;}
      if(!current())return;
      const start=this.context.currentTime;
      // Public cues stay identical across themes, like the public animation.
      const pitch=theme==='2015'&&kind!=='public'?Math.pow(2,-2/12):1;
      try{
        for(const [offset,frequency,duration] of cues[kind]||cues.small){
          const source=this.context.createOscillator(),gain=this.context.createGain();
          source.type='sine';source.frequency.setValueAtTime(frequency*pitch,start+offset);
          gain.gain.setValueAtTime(0,start+offset);
          gain.gain.linearRampToValueAtTime(.09,start+offset+.008);
          gain.gain.exponentialRampToValueAtTime(.0001,start+offset+duration);
          gain.gain.linearRampToValueAtTime(0,start+offset+duration+.015);
          source.connect(gain).connect(this.context.destination);
          let cleaned=false;
          source.onended=()=>{
            if(cleaned)return;cleaned=true;
            this.sources.delete(source);source.disconnect();gain.disconnect();
          };
          this.sources.add(source);
          source.start(start+offset);source.stop(start+offset+duration+.02);
        }
      }catch(error){this.stop();throw error;}
    }
  };
})();
