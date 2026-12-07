type DescriptionTextProps = { text: string | null; emptyText: string };

/** A user-authored description as stored (line breaks kept), or a muted placeholder when it is empty. */
export function DescriptionText({ text, emptyText }: DescriptionTextProps) {
  return text === null ? (
    <p className="text-muted-foreground">{emptyText}</p>
  ) : (
    <p className="max-w-2xl whitespace-pre-line break-words">{text}</p>
  );
}
