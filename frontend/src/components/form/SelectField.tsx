import FloatingSelectField from './FloatingSelectField'
import type { FloatingSelectFieldProps } from './FloatingSelectField'

// Keep the existing field API while using the same dropdown in every form.
interface SelectFieldProps extends FloatingSelectFieldProps {
  floatingLabel?: boolean
}

export default function SelectField({ floatingLabel: _floatingLabel, ...props }: SelectFieldProps) {
  return <FloatingSelectField {...props} />
}