export const OTHER_OPTION_VALUE = '__campusloop_other__'

export function resolveCustomOption(value, customValue = '') {
  return value === OTHER_OPTION_VALUE ? customValue.trim() : value.trim()
}
