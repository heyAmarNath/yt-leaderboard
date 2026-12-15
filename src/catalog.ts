export const CATEGORIES = [
	{ slug: "news", name: "News" },
	{ slug: "comedy", name: "Stand-up Comedy" },
	{ slug: "music", name: "Music" },
] as const;

export type Category = (typeof CATEGORIES)[number];

export type CategorySlug = Category["slug"];

export type CatalogChannel = {
	youtubeId: string;
	category: CategorySlug;
};

export const CHANNELS: readonly CatalogChannel[] = [
	{ youtubeId: "UCt4t-jeY85JegMlZ-E5UWtA", category: "news" }, // @aajtak
	{ youtubeId: "UCRWFSbif-RFENbBrSiez1DA", category: "news" }, // @abpnews
	{ youtubeId: "UCZFMm1mMw0F81Z37aaEzTUA", category: "news" }, // @ndtv
	{ youtubeId: "UCYPvAwZP8pZhSMW8qs7cVCw", category: "news" }, // @indiatoday
	{ youtubeId: "UC_gUM8rL-Lrg6O3adPW9K1g", category: "news" }, // @wion
	{ youtubeId: "UC16niRr50-MSBwiO3YDb3RA", category: "news" }, // @bbcnews
	{ youtubeId: "UCupvZG-5ko_eiXAupbDfxWw", category: "news" }, // @cnn
	{ youtubeId: "UCNye-wNBqNL5ZzHSJj3l8Bg", category: "news" }, // @aljazeeraenglish
	{ youtubeId: "UCoMdktPbSTixAyNGwb-UYkQ", category: "news" }, // @skynews
	{ youtubeId: "UCknLrEdhRCp1aegoMqRaCZg", category: "news" }, // @dwnews

	{ youtubeId: "UCAov2BBv1ZJav0c_yHEciAw", category: "comedy" }, // @samayrainaofficial
	{ youtubeId: "UCkS7Vxu4PjM99w0Is6idjcg", category: "comedy" }, // @zakirkhan
	{ youtubeId: "UCAYum5hCyfkSH5T3vSD_kwQ", category: "comedy" }, // @aakashgupta
	{ youtubeId: "UCzNq9i-DlDDBLjPerVzJW-A", category: "comedy" }, // @kennysebastian
	{ youtubeId: "UCeP5_FL11TnvXuvrFvALJyA", category: "comedy" }, // @gauravkapoor
	{ youtubeId: "UCObk_g1hQBy0RKKriVX_zOQ", category: "comedy" }, // @netflixisajoke
	{ youtubeId: "UC8bTQzxgvKkXDAaWkeuUlkg", category: "comedy" }, // @trevornoah
	{ youtubeId: "UCvlVuntLjdURVD3b3Hx7kxw", category: "comedy" }, // @drybarcomedy
	{ youtubeId: "UCqq3PZwp8Ob8_jN0esCunIw", category: "comedy" }, // @justforlaughs
	{ youtubeId: "UCGmMFJB36GBXTgaLtfGd6Jg", category: "comedy" }, // @marknormand

	{ youtubeId: "UCq-Fj5jknLsUf-MWSy4_brA", category: "music" }, // @tseries
	{ youtubeId: "UCFFbwnve3yF62-tVXkTyHqg", category: "music" }, // @zeemusiccompany
	{ youtubeId: "UCJrDMFOdv1I2k8n9oK_V21w", category: "music" }, // @tipsofficial
	{ youtubeId: "UC56gTxNs4f9xZ7Pa2i5xNzg", category: "music" }, // @sonymusicindia
	{ youtubeId: "UC_A7K2dXFsTMAciGmnNxy-Q", category: "music" }, // @saregamamusic
	{ youtubeId: "UCOmHUn--16B90oW2L6FRR3A", category: "music" }, // @blackpink
	{ youtubeId: "UC3IZKseVpdzPSBaWxBxundA", category: "music" }, // @hybelabels
	{ youtubeId: "UCIwFjwMjI0y7PDBVEO9-bkQ", category: "music" }, // @justinbieber
	{ youtubeId: "UCqECaJ8Gagnn7YCbPEzWH6g", category: "music" }, // @taylorswift
	{ youtubeId: "UC0C-w0YjGpqDXGB8IHb662A", category: "music" }, // @edsheeran
];
