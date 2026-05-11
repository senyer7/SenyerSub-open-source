import styles from './Checkbox.module.css';

interface CheckboxProps {
  label: string;
  checked: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean;
  className?: string;
}

export const Checkbox = ({ label, checked, onChange, disabled, className = '' }: CheckboxProps) => {
  return (
    <label className={`${styles.wrapper} ${className} ${disabled ? styles.disabled : ''}`}>
      <input
        type="checkbox"
        className={styles.input}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
      />
      <span className={styles.checkmark}>✓</span>
      <span className={styles.label}>{label}</span>
    </label>
  );
};
