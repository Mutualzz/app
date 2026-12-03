const parseVersion = (version: string) => {
  const [core, ...preParts] = version.trim().replace(/^v/i, "").split("-");
  const numbers = core.split(".").map((part) => {
    const number = parseInt(part, 10);
    return Number.isFinite(number) ? number : 0;
  });
  while (numbers.length < 3) numbers.push(0);
  return { numbers: numbers.slice(0, 3), pre: preParts.join("-") };
};

const NUMERIC_IDENTIFIER = /^\d+$/;

const comparePreRelease = (candidate: string, current: string): number => {
  const candidateParts = candidate.split(".");
  const currentParts = current.split(".");
  const length = Math.max(candidateParts.length, currentParts.length);
  for (let i = 0; i < length; i++) {
    const candidatePart = candidateParts[i];
    const currentPart = currentParts[i];
    if (candidatePart === undefined) return -1;
    if (currentPart === undefined) return 1;
    const candidateIsNumber = NUMERIC_IDENTIFIER.test(candidatePart);
    const currentIsNumber = NUMERIC_IDENTIFIER.test(currentPart);
    if (candidateIsNumber && currentIsNumber) {
      const difference = Number(candidatePart) - Number(currentPart);
      if (difference !== 0) return Math.sign(difference);
      continue;
    }
    if (candidateIsNumber) return -1;
    if (currentIsNumber) return 1;
    if (candidatePart !== currentPart)
      return candidatePart > currentPart ? 1 : -1;
  }
  return 0;
};

export function isNewerVersion(candidate: string, current: string): boolean {
  const candidateVersion = parseVersion(candidate);
  const currentVersion = parseVersion(current);

  for (let i = 0; i < 3; i++) {
    if (candidateVersion.numbers[i] !== currentVersion.numbers[i])
      return candidateVersion.numbers[i] > currentVersion.numbers[i];
  }

  if (candidateVersion.pre && !currentVersion.pre) return false;
  if (!candidateVersion.pre && currentVersion.pre) return true;
  return comparePreRelease(candidateVersion.pre, currentVersion.pre) > 0;
}
