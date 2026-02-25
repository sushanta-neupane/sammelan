"use client";
import Button from "@/components/common/Button";
import InputField from "@/components/common/InputField";
import Link from "next/link";

const LoginForm = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-blue-100 to-purple-100 p-5">
      <div className="bg-white flex flex-col space-y-3 rounded-2xl px-9 py-10 w-full max-w-md shadow-xl">
        <h1 className="text-2xl text-center font-medium">Evently</h1>
        <div className="flex flex-col space-y-8">
          <div className="flex flex-col justify-center items-center space-y-2">
            <h2 className="text-2xl font-bold">Welcome Back</h2>
            <p className="text-gray-600  ">
              Please enter your details to sign in
            </p>
          </div>

          <div className="flex items-center gap-3 mb-5">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="text-xs text-gray-400">or</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          <div className="flex justify-center items-center gap-10">
            <Button
              type="button"
              text=""
              onClick={() => console.log("button clicked")}
              className="text-sm text-white flex justify-center items-center border"
            >
              <img
                src=".\assets\google.webp"
                alt="google"
                height={20}
                width={20}
              />
            </Button>
            <Button
              type="button"
              text=""
              onClick={() => console.log("button clicked")}
              className="text-sm text-white flex justify-center items-center border"
            >
              <img
                src=".\assets\Meetup_Logo.png"
                alt="google"
                height={20}
                width={20}
              />
            </Button>
          </div>
        </div>

        <div className="w-full flex flex-col space-y-2 ">
          <InputField
            label="Name:"
            placeholder="Enter Your name"
            type="text"
            labelClassName="py-1"
            className="placeholder-gray-500 placeholder:text-xs pl-3 text-sm"
          />
          <InputField
            label="Email"
            placeholder="Enter You Email"
            type="email"
            labelClassName="py-1"
            className="placeholder-gray-500 placeholder:text-xs text-sm pl-3"
          />
          <InputField
            label="Password"
            placeholder="Enter You Password"
            type="password"
            labelClassName="py-1"
            className="placeholder-gray-500 placeholder:text-xs pl-3"
          />
        </div>
        <div className="flex flex-col space-y-4">
          <Button
            text=""
            onClick={() => console.log("button clicked")}
            type="button"
            className="bg-blue-500 text-white text-xs font-bold py-2"
          >
            Click here to Sign Up
          </Button>

          <div className="text-xs underline flex justify-center">
            <Link href="">Already signed up? Log In</Link>
          </div>
        </div>
        
      </div>
    </div>
  );
};

export default LoginForm;
