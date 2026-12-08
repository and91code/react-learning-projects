import { UserRound } from "lucide-react";
import { useEffect, useState } from "react";

const avatarSizes = {
  sm: {
    container: "size-10",
    icon: 20,
  },
  lg: {
    container: "size-20",
    icon: 32,
  },
} as const;

export function ProfileAvatar({
  photoURL,
  size = "sm",
}: {
  photoURL: string | null | undefined;
  size?: keyof typeof avatarSizes;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const dimensions = avatarSizes[size];

  useEffect(() => {
    setImageFailed(false);
  }, [photoURL]);

  const className = `${dimensions.container} shrink-0 rounded-full border border-white/10 object-cover`;

  if (!photoURL || imageFailed) {
    return (
      <span
        className={`flex ${dimensions.container} shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/10 text-slate-300`}
      >
        <UserRound size={dimensions.icon} aria-hidden="true" />
      </span>
    );
  }

  return (
    <img
      className={className}
      src={photoURL}
      alt=""
      aria-hidden="true"
      onError={() => setImageFailed(true)}
    />
  );
}
