import episodesData from '@/data/episodes.json';
import EditEpisodeClient from './EditEpisodeClient';

export function generateStaticParams() {
  const list = episodesData.map((ep) => ({ id: ep.id }));
  list.push({ id: 'new' });
  return list;
}

export default async function EditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditEpisodeClient id={id} />;
}
