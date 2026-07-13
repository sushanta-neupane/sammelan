type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  labelClassName?: string;
  error?: string;
};

const InputField = ({
  id,
  label,
  className = "",
  labelClassName = "",
  error,
  ...props
}: InputProps) => {
  return (
    <div className="w-full flex flex-col">
      {label && (
        <label
          htmlFor={id}
          className={`block text-sm font-medium text-gray-700 ${labelClassName}`}
        >
          {label}
        </label>
      )}
      <input
        id={id}
        className={`px-3 py-2 border rounded-lg text-sm outline-none transition-colors ${
          error
            ? "border-red-400 focus:border-red-500"
            : "border-gray-300 focus:border-primary focus:ring-2 focus:ring-primary/20"
        } ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
};

export default InputField;
