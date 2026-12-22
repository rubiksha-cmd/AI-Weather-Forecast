import { useAppStore } from '../modules/AppStore';
import { FEATURE_REGISTRY } from '../modules/featureRegistry';

export default function WorkspaceHost() {
  const { workspace } = useAppStore();
  const mod = FEATURE_REGISTRY.find((f) => f.id === workspace) ?? FEATURE_REGISTRY[0];
  const Component = mod.component;
  return <Component />;
}
