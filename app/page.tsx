import { SearchEngagement } from "./components/SearchEngagement";

export default function Home() {
  return (
    <main className="min-h-screen p-8 bg-white">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8 text-gray-800">
          Engagement Context
        </h1>
        <SearchEngagement />
      </div>
    </main>
  );
}
