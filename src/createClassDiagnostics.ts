export type ClassDiagnostic={attacks:number;kills:number;attackStops:number;blocked:number};

export const createClassDiagnostics=()=>({
 infantry:{attacks:0,kills:0,attackStops:0,blocked:0},
 spearman:{attacks:0,kills:0,attackStops:0,blocked:0},
 cavalry:{attacks:0,kills:0,attackStops:0,blocked:0},
 archer:{attacks:0,kills:0,attackStops:0,blocked:0},
 healer:{attacks:0,kills:0,attackStops:0,blocked:0}
});
