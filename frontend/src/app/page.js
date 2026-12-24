import SearchBar from '@/components/SearchBar';
import TrendingProcedures from '@/components/TrendingProcedures';
import CategoryBrowser from '@/components/CategoryBrowser';
import { Sparkles } from 'lucide-react';

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-50 pb-16">
      <section className="bg-gradient-to-b from-blue-50/90 to-gray-50 border-b border-blue-100/70 pt-10 pb-8 px-4">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-1.5 bg-white border border-blue-200 text-blue-700 text-xs font-bold px-3.5 py-1.5 rounded-full shadow-xs mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>راهنمای جامع امور اداری و دانشجویی</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            به دنبال چه رویه اداری هستید؟
          </h1>
          <p className="text-gray-600 mt-2.5 mb-8 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            مدارک لازم، مسئول مربوطه، ساختمان و ساعات کاری را پیش از مراجعه حضوری دقیق بررسی کنید.
          </p>

          <SearchBar />
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4">
        <TrendingProcedures />
        <CategoryBrowser />
      </div>
    </main>
  );
}