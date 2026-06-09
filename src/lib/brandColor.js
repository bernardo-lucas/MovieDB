const COLORS = ['#105ed3', '#F5C200', '#e0731a', '#0EA05A', '#5633d4', '#E01A2B']

export function randomBrandColor() {
  return COLORS[Math.floor(Math.random() * COLORS.length)]
}
