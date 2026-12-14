import { OTHER_OPTION_VALUE } from '../utils/customOptions'

export default function CustomOptionSelect({
  id,
  name,
  label,
  value,
  customValue = '',
  onChange,
  onCustomChange,
  options,
  emptyLabel,
  required = false,
  placeholder,
  maxLength = 80,
  className = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-indigo-400',
}) {
  const customActive = value === OTHER_OPTION_VALUE || (value && !options.includes(value))
  const customText = customValue || (customActive && value !== OTHER_OPTION_VALUE ? value : '')
  const otherId = id ? `${id}-custom` : undefined

  return (
    <div className="space-y-2">
      {label && <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">{label}</label>}
      <select
        id={id}
        name={customActive ? undefined : name}
        value={customActive ? OTHER_OPTION_VALUE : value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        className={className}
      >
        {emptyLabel && <option value="">{emptyLabel}</option>}
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
        <option value={OTHER_OPTION_VALUE}>Other</option>
      </select>
      {customActive && (
        <input
          id={otherId}
          name={name ? `${name}Custom` : undefined}
          required={required}
          maxLength={maxLength}
          value={customText}
          onChange={(event) => {
            onChange(OTHER_OPTION_VALUE)
            onCustomChange?.(event.target.value)
          }}
          placeholder={placeholder || `Enter ${label?.toLowerCase() || 'your own option'}`}
          aria-label={`Custom ${label || 'option'}`}
          className={className}
        />
      )}
    </div>
  )
}
