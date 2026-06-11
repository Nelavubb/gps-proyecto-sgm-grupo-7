import Icon from './Icon';

interface ProfileCardProps {
  iconName: 'user' | 'wrench' | 'shield' | 'chart';
  title: string;
  subtitle: string;
  selected?: boolean;
  onClick?: () => void;
}

export default function ProfileCard({
  iconName,
  title,
  subtitle,
  selected = false,
  onClick,
}: ProfileCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded border px-4 py-3 text-left transition-colors ${
        selected
          ? 'border-emerald-700 bg-emerald-700 text-white'
          : 'border-stone-200 bg-white hover:border-stone-300'
      }`}
    >
      <Icon
        name={iconName}
        className={`h-5 w-5 ${selected ? 'text-emerald-200' : 'text-stone-500'}`}
      />
      <div>
        <p
          className={`text-sm font-semibold ${selected ? 'text-white' : 'text-stone-800'}`}
        >
          {title}
        </p>
        <p
          className={`font-mono text-xs ${selected ? 'text-emerald-200' : 'text-stone-500'}`}
        >
          {subtitle}
        </p>
      </div>
    </button>
  );
}
