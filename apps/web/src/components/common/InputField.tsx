import { HtmlHTMLAttributes } from "react";

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  labelClassName ? : string
};
const InputField = ({ id, label, className = "", labelClassName="",
      ...props }: InputProps) => {
  return (
    <div className="w-full flex flex-col">
      {label && (
        <label htmlFor={id} className={`block text-sm font-medium text-gray-700 ${labelClassName} `}>
          {label}
        </label>
      )}
      <input className={`  px-1 py-1 border rounded-sm ${className} `} id={id} 
      {...props}
      />
    </div>
  );
};

export default InputField;
