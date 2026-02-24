'use client';

import { useForm } from 'react-hook-form';
import { signIn } from '@/action/auth.action';

type LoginFormValues = {
  email: string;
  password: string;
};

const LoginForm = () => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>();

  const onSubmit = async (data: LoginFormValues) => {
    const result = await signIn(data.email, data.password);
    if (result.success) {
      console.log('Login successful:', result.data);

      localStorage.setItem('user', JSON.stringify(result.data?.user));
    } else {
      console.log('Login failed:', result.message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} style={{ maxWidth: 320 }}>
      <div style={{ marginBottom: 12 }}>
        <label>Email</label>
        <input
          type="email"
          {...register('email', {
            required: 'Email is required',
          })}
          style={{ width: '100%', padding: 8 }}
        />
        {errors.email && <p style={{ color: 'red' }}>{errors.email.message}</p>}
      </div>

      <div style={{ marginBottom: 12 }}>
        <label>Password</label>
        <input
          type="password"
          {...register('password', {
            required: 'Password is required',
          })}
          style={{ width: '100%', padding: 8 }}
        />
        {errors.password && (
          <p style={{ color: 'red' }}>{errors.password.message}</p>
        )}
      </div>

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Logging in...' : 'Login'}
      </button>
    </form>
  );
};

export default LoginForm;
