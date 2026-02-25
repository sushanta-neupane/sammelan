import { EnumValues } from "zod";

type ButtonProps = {
    text : string;
    children: React.ReactNode;
    type?: "reset" | "submit" | "button";
    onClick : ()=> void
    className? : string
}

const Button = ({
text,
children,
className ="",
type = "button",
onClick,
}: ButtonProps )=> {
  return (
    <button 
        className={`px-15 py-1 rounded-sm border hover:cursor-pointer focus:outline ${className}`}  
        onClick={onClick}
    >
        {children}
        {text}
    </button>
  );
}

export default Button