/** "report.pdf" + "compressed" -> "report (compressed).pdf"; avoids names in `taken`. */
export function outputName(inputName: string, action: string, ext?: string, taken?: Set<string>): string {
  const dot = inputName.lastIndexOf(".");
  const hasExt = dot > 0 && dot < inputName.length - 1;
  const base = hasExt ? inputName.slice(0, dot) : inputName;
  const extension = ext ?? (hasExt ? inputName.slice(dot + 1) : "");
  const suffix = extension ? `.${extension}` : "";
  let name = `${base} (${action})${suffix}`;
  for (let n = 2; taken?.has(name); n++) name = `${base} (${action} ${n})${suffix}`;
  return name;
}
