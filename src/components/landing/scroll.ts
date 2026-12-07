export function scrollToSection(id: string): void {
  if (typeof document === "undefined") return;
  const element = document.getElementById(id);
  element?.scrollIntoView({ behavior: "smooth", block: "start" });
}
