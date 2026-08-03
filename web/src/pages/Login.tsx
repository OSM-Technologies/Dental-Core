import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { gql } from '@apollo/client';
import { useMutation } from '@apollo/client/react';
import { apolloClient } from '@/lib/apollo';
import { setSession } from '@/lib/auth';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { FormField } from '@/components/ui/form-field';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Mail, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

const LOGIN_MUTATION = gql`
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      accessToken
      refreshToken
      mustChangePassword
      user {
        id
        email
        firstName
        lastName
        roles
        permissions
      }
    }
  }
`;

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  interface LoginResponse {
    login: {
      accessToken: string;
      refreshToken: string;
      mustChangePassword?: boolean;
      user: {
        id: string;
        email: string;
        firstName: string;
        lastName: string;
        roles: string[];
        permissions: string[];
      };
    };
  }

  const navigate = useNavigate();

  const [login, { loading }] = useMutation<LoginResponse>(LOGIN_MUTATION, {
    onCompleted: (data) => {
      if (!data) return;
      setSession(data.login);
      apolloClient.clearStore().then(() => {
        navigate(data.login.mustChangePassword ? '/change-password' : '/dashboard', { replace: true });
      });
    },
    onError: () => {
      setError('Credenciales inválidas. Verifica tu email y contraseña.');
    },
  });
  const credentialError = error.startsWith('Credenciales');
  const emailInvalid = !!error && (!email || credentialError);
  const passwordInvalid = !!error && (!password || credentialError);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email || !password) {
      setError('Todos los campos son requeridos.');
      return;
    }
    login({ variables: { input: { email, password } } });
  };

  return (
    <div className="flex min-h-svh items-center justify-center bg-background p-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <div className="mx-auto mb-2 flex items-center justify-center">
            <div className="h-14 w-14 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground text-xl font-bold font-heading">
              DC
            </div>
          </div>
          <CardTitle>DentalCore</CardTitle>
          <CardDescription>
            Ingresa tus credenciales para acceder al sistema
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {error && (
              <Alert id="login-error" variant="destructive" className="mb-4">
                <AlertCircle className="size-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <FormField>
              <Label htmlFor="email">Correo electrónico</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="nombre@ejemplo.com"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(''); }}
                  className={cn('pl-10', emailInvalid && 'border-destructive')}
                  aria-invalid={emailInvalid}
                  aria-describedby={emailInvalid ? 'login-error' : undefined}
                  autoComplete="email"
                />
              </div>
            </FormField>

            <FormField>
              <Label htmlFor="password">Contraseña</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(''); }}
                  className={cn('pl-10 pr-10', passwordInvalid && 'border-destructive')}
                  aria-invalid={passwordInvalid}
                  aria-describedby={passwordInvalid ? 'login-error' : undefined}
                  autoComplete="current-password"
                />
                <Button
                  variant="ghost"
                  size="icon-xs"
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </Button>
              </div>
            </FormField>
          </CardContent>

          <CardFooter>
            <Button type="submit" className="w-full" loading={loading}>
              {loading ? 'Ingresando...' : 'Iniciar sesión'}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
