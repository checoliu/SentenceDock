import {expect,it} from 'vitest';
import {resolveConfig} from 'vite';
import {readFileSync} from 'node:fs';
it('production includes only the application entry and disables source maps',async()=>{
 const config=await resolveConfig({logLevel:'silent'},'build','production');
 expect(config.build.rollupOptions.input).toEqual({main:'index.html'});
 expect(config.build.sourcemap).toBe(false);
});
it('explicit labs mode preserves every local test entry in a separate output',async()=>{
 const config=await resolveConfig({logLevel:'silent'},'build','labs');
 expect(Object.keys(config.build.rollupOptions.input)).toHaveLength(10);
 expect(config.build.outDir).toBe('dist-labs');
});
it('deployment uploads use a source allowlist without audits, profiles or environment files',()=>{
 const rules=readFileSync('.vercelignore','utf8').split(/\r?\n/);
 expect(rules).toContain('*');
 for(const necessary of ['!src/**','!public/**','!package.json','!package-lock.json','!vite.config.ts','!index.html'])expect(rules).toContain(necessary);
 for(const line of rules.filter(x=>x.startsWith('!')))expect(line).not.toMatch(/artifacts|test-tools|\.env|\.git\//);
});
