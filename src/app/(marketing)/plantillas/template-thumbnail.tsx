import { InvitationCover, resolveTheme, templates } from "@/modules/templates";
import { previewData } from "./preview-data";

export function TemplateThumbnail({ template, className, featured = false, event }: {
  event?: { title: string; startsAt: string };
  template: (typeof templates)[string];
  className: string;
  featured?: boolean;
}) {
  const sample = previewData(template.id);
  const { fonts, style } = resolveTheme({
    templateId: template.id,
    paletteId: template.defaultPaletteId,
    fontPairId: template.defaultFontPairId,
  });

  return (
    <div aria-hidden className={`inv inv-template-preview overflow-hidden ${fonts.className} ${className}`} style={style}>
      <InvitationCover
        layout={template.id}
        artwork={template.artwork}
        title={event?.title ?? sample.hosts ?? sample.title}
        startsAt={event?.startsAt ?? sample.startsAt}
        thumbnail
        featured={featured}
      />
    </div>
  );
}
