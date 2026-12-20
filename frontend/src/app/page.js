import SearchBar from '@/components/SearchBar';
import TrendingProcedures from '@/components/TrendingProcedures';
import CategoryBrowser from '@/components/CategoryBrowser';
import { GraduationCap } from 'lucide-react';

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-50 pb-16">
      <header className="bg-white shadow-sm border-b border-gray-200 py-8 px-4">
        <div className="max-w-5xl mx-auto flex items-center justify-center gap-3">
          <GraduationCap className="w-10 h-10 text-blue-600 shrink-0" />
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            پورتال راهنمای دانشجویان دانشگاه
          </h1>
        </div>
        <p className="text-center text-gray-500 mt-2 text-sm sm:text-base font-medium">
          پاسخ تمام سوالات اداری شما اینجاست! جستجو کنید و مسیر دقیق مراجعه را بیابید.
        </p>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-10">
        <SearchBar />
        <TrendingProcedures />
        <CategoryBrowser />
      </div>
    </main>
  );
}