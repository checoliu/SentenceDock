// Wall time spent in background synthesis, not a claim about OS CPU percentage.
export class PreparationBudget{
 private samples:{ms:number;time:number}[]=[];
 constructor(private allowance=12000,private window=60000){}
 spent(now=performance.now()){this.samples=this.samples.filter(s=>now-s.time<this.window);return this.samples.reduce((n,s)=>n+s.ms,0);}
 canRun(now=performance.now(),allowance=this.allowance){return this.spent(now)<allowance;}
 record(ms:number,now=performance.now()){if(Number.isFinite(ms)&&ms>0)this.samples.push({ms,time:now});}
}
