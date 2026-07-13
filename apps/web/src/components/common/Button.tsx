type ButtonProps = {
  text?: string;
  children?: React.ReactNode;
  type?: "reset" | "submit" | "button";
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
};

const Button = ({
  text,
  children,
  className = "",
  type = "button",
  onClick,
  disabled,
}: ButtonProps) => {
  return (
    <button
      type={type}
      className={`px-4 py-2 rounded-sm border hover:cursor-pointer focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
      {text}
    </button>
  );
};

export default Button;
