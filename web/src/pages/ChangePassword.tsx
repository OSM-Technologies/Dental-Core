import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { gql } from '@apollo/client';
import { useMutation } from '@apollo/client/react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { FormField } from '@/components/ui/form-field';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Lock, KeyRound, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { notifySuccess } from '@/lib/toast';

const CHANGE_PASSWORD_MUTATION = gql`
  mutation ChangeMyPassword($input: ChangeMyPasswordInput!) {
    changeMyPassword(input: $input)
  }
`;

const PASSWORD_HINT = 'Mínimo 8 caracteres, al menos una letra y un número.';
const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

export default function ChangePassword() {
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [saveError, setSaveError] = useState('');

  const [changePassword, { loading }] = useMutation(CHANGE_PASSWORD_MUTATION, {
    onCompleted: () => {
      notifySuccess('Contraseña actualizada');
      navigate('/dashboard', { replace: true });
    },
    onError: (err) => {
      const errObj = err as {
        message?: string;
        graphQLErrors?: { message?: string }[];
      };
      const message =
        errObj?.graphQLErrors?.[0]?.message || errObj?.message;
      if (message === 'Invalid current password') {
        setError('La contraseña actual es incorrecta.');
        return;
      }
      setSaveError('No se pudo cambiar la contraseña. Inténtalo de nuevo.');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaveError('');
    if (!currentPassword) {
      setError('La contraseña actual es obligatoria.');
      return;
    }
    if (!newPassword) {
      setError('La nueva contraseña es obligatoria.');
      return;
    }
    if (!PASSWORD_PATTERN.test(newPassword)) {
      setError(PASSWORD_HINT);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    changePassword({
      variables: { input: { currentPassword, newPassword } },
    });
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
          <CardTitle>Cambiar contraseña</CardTitle>
          <CardDescription>
            Por seguridad, debes definir una nueva contraseña antes de continuar.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {(error || saveError) && (
              <Alert id="change-password-error" variant="destructive" className="mb-4">
                <AlertCircle className="size-4" />
                <AlertDescription>{error || saveError}</AlertDescription>
              </Alert>
            )}

            <FormField>
              <Label htmlFor="current-password">Contraseña actual</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="current-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Tu contraseña actual"
                  value={currentPassword}
                  onChange={(e) => { setCurrentPassword(e.target.value); setError(''); }}
                  className={cn('pl-10 pr-10')}
                  aria-invalid={!!error}
                  aria-describedby={error ? 'change-password-error' : undefined}
                  autoComplete="current-password"
                />
              </div>
            </FormField>

            <FormField>
              <Label htmlFor="new-password">Nueva contraseña</Label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="new-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder={PASSWORD_HINT}
                  value={newPassword}
                  onChange={(e) => { setNewPassword(e.target.value); setError(''); }}
                  className="pl-10 pr-10"
                  aria-invalid={!!error}
                  aria-describedby={error ? 'change-password-error' : undefined}
                  autoComplete="new-password"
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

            <FormField>
              <Label htmlFor="confirm-password">Confirmar contraseña</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Repite la nueva contraseña"
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); setError(''); }}
                  className={cn('pl-10 pr-10')}
                  aria-invalid={!!error}
                  aria-describedby={error ? 'change-password-error' : undefined}
                  autoComplete="new-password"
                />
              </div>
            </FormField>
          </CardContent>

          <CardFooter>
            <Button type="submit" className="w-full" loading={loading}>
              {loading ? 'Guardando...' : 'Cambiar contraseña'}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
