// The native input language belongs to Popeye. Never parse or rewrite it here.
export function executeProgram(engine, input, memoryMb) {
  engine.FS.mkdirTree('/work');
  engine.FS.chdir('/work');
  engine.FS.writeFile('/problem.inp', input);
  return engine.callMain(['-maxmem', `${memoryMb}M`, '/problem.inp']);
}
