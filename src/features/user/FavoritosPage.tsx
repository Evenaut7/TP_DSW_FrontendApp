import { Star } from 'lucide-react';
import { useUser } from '@/features/user';
import Navbar from '@/components/layout/Navbar';
import RedirectScreen from '@/components/layout/RedirectScreen';
import PantallaDeCarga from '@/components/ui/PantallaDeCarga';
import PageHeader from '@/components/ui/PageHeader';
import { ListadoPDI } from '@/features/pdi';
import type { PDI } from '@/types';

function FavoritosPage() {
    const { user, loading } = useUser();

    // Obtener favoritos directamente del usuario (ya son objetos PDI completos)
    const favoritosPDIs: PDI[] = user?.favoritos || [];

    if (loading) return <PantallaDeCarga mensaje="tus favoritos" />;

    // Si no hay usuario, mostrar modal de redirección
    if (!user) {
        return <RedirectScreen message="Debes iniciar sesión para ver tus favoritos" />;
    }

    // Si no hay favoritos, mostrar modal personalizado
    if (favoritosPDIs.length === 0) {
        return (
            <RedirectScreen
                title="Sin Favoritos"
                message="Todavía no tienes ningún punto de interés favorito!"
                buttonText="Explorar localidades"
                redirectTo="/"
            />
        );
    }

    const cantidad = favoritosPDIs.length;
    const plural = cantidad !== 1 ? 's' : '';

    return (
        <div className="page-background">
            <Navbar />
            <div className="max-w-4xl mx-auto px-4 pt-32 pb-16 space-y-6">
                <PageHeader
                    title="Favoritos" icon={Star}
                    summary={`${cantidad} punto${plural} de interés guardado${plural}`}
                />
                <ListadoPDI pdis={favoritosPDIs} />
            </div>
        </div>
    );
}

export default FavoritosPage;
