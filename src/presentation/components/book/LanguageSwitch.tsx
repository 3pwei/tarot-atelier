import {
  SITE_LANGUAGES,
  type SiteLanguage,
} from "@/application/use-cases/languagePreference";
import { LANGUAGE_SWITCH_COPY } from "@/presentation/components/book/bookTitles";

/**
 * 中 / EN, set as the book's raised lettering: the language in use is
 * underlined and pressed; the other turns the titles to it.
 */
export function LanguageSwitch({
  language,
  onChoose,
}: {
  readonly language: SiteLanguage;
  readonly onChoose: (language: SiteLanguage) => void;
}) {
  return (
    <span
      className="book-language"
      role="group"
      aria-label={LANGUAGE_SWITCH_COPY.group}
    >
      {SITE_LANGUAGES.map((option) => (
        <button
          key={option}
          type="button"
          className="book-float book-language__option"
          lang={option}
          aria-label={LANGUAGE_SWITCH_COPY.label(option)}
          aria-pressed={option === language}
          onClick={() => onChoose(option)}
        >
          {LANGUAGE_SWITCH_COPY.names[option]}
        </button>
      ))}
    </span>
  );
}
