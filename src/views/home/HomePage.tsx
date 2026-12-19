import { DiagramWorkspace } from '@/modules/editor/DiagramWorkspace';
import { useHome } from '@/modules/editor/hooks/useHome';

export default function HomePage() {
  const home = useHome();
  return <DiagramWorkspace home={home} />;
}
