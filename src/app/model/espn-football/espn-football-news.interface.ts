import { EspnCategory } from "./espn-football-categories.interface";

export interface EspnNewsResponse {
  header: string;
  link: EspnLink;
  articles: EspnArticle[];
}

export interface CompetitionNews {
  competition: string;
  competitionId: string;
  articles: EspnArticle[];
}

export interface EspnArticle {
  id: number;
  competition?: string;
  nowId?: string;
  contentKey?: string;
  dataSourceIdentifier?: string;
  type: 'Story' | 'HeadlineNews' | 'Media' | string;
  headline: string;
  description?: string;
  lastModified?: string;
  published?: string;
  images?: EspnImage[];
  categories?: EspnCategory[];
  byline?: string;
  links?: EspnArticleLinks;
  premium?: boolean;
}

export interface EspnImage {
  dataSourceIdentifier?: string;
  id?: number;
  type?: string;
  name?: string;
  alt?: string;
  caption?: string;
  credit?: string;
  height?: number;
  width?: number;
  url: string;
}

export interface EspnLink {
  language?: string;
  rel?: string[];
  href: string;
  text?: string;
  shortText?: string;
  isExternal?: boolean;
  isPremium?: boolean;
}

export interface EspnArticleLinks {
  api?: {
    artwork?: EspnHref;
    self?: EspnHref;
  };
  app?: {
    sportscenter?: EspnHref;
  };
  sportscenter?: EspnHref;
  mobile?: EspnHref;
  web?: EspnWebLink;
}

export interface EspnHref {
  href: string;
}

export interface EspnWebLink extends EspnHref {
  self?: EspnHref & {
    dsi?: EspnHref;
  };
}
