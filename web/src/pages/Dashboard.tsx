import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

function getUserFromStorage() {
  try {
    return JSON.parse(localStorage.getItem('user') || '{}');
  } catch {
    return {};
  }
}

export default function Dashboard() {
  const user = getUserFromStorage();

  return (
    <div className="flex min-h-svh items-center justify-center bg-[#F5F7F8] p-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <div className="mx-auto mb-2 flex items-center justify-center">
            <div className="h-14 w-14 rounded-full bg-[#4DB6AC] flex items-center justify-center text-[#1D2B2E] text-xl font-bold font-heading">
              DC
            </div>
          </div>
          <CardTitle>Bienvenido{user.firstName ? `, ${user.firstName}` : ''}</CardTitle>
          <CardDescription>
            Panel de control de DentalCore
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-[rgba(29,43,46,0.70)]">
            Has iniciado sesion correctamente.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
