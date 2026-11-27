import Navbar from '@/components/layout/Navbar.tsx';

type Props = {
  mensaje?: string;
};

const PantallaDeCarga: React.FC<Props> = ({ mensaje = '' }) => {
  return (
    <>
      <Navbar />
      <div className="page-background flex flex-col items-center justify-center gap-6">
        <div className="flex flex-col items-center gap-4 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-gray-200 dark:border-slate-700 rounded-2xl shadow-xl px-12 py-10">
          <div className="w-12 h-12 border-4 border-gray-200 dark:border-slate-600 border-t-blue-500 dark:border-t-blue-500 rounded-full animate-spin" />
          <p className="text-gray-700 dark:text-slate-200 font-medium text-lg tracking-wide">
            Cargando{mensaje ? ` ${mensaje}` : ''}...
          </p>
        </div>
      </div>
    </>
  );
};

export default PantallaDeCarga;
