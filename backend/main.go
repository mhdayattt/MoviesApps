package main

import (
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/url"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/PuerkitoBio/goquery"
	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
)

// ==========================================
// STRUKTUR DATA
// ==========================================

type Film struct {
	Category      string `json:"category"`
	CategoryTitle string `json:"category_title"`
	Title         string `json:"title"`
	PosterURL     string `json:"poster_url"`
	URL           string `json:"url"`
	Rating        string `json:"rating"`
	Year          string `json:"year"`
	Episode       string `json:"episode"`
	Season        string `json:"season"`
	Duration      string `json:"duration"`
	Genre         string `json:"genre"`
}

type FilmDetail struct {
	TitleClean      string    `json:"title_clean"`
	PosterURLDetail string    `json:"poster_url_detail"`
	RatingDetail    string    `json:"rating_detail"`
	Quality         string    `json:"quality"`
	Resolution      string    `json:"resolution"`
	Duration        string    `json:"duration"`
	Countries       string    `json:"countries"`
	GenresDetail    string    `json:"genres_detail"`
	SynopsisFull    string    `json:"synopsis_full"`
	Subtitle        string    `json:"subtitle"`
	Director        string    `json:"director"`
	Actors          string    `json:"actors"`
	Votes           string    `json:"votes"`
	ReleaseDate     string    `json:"release_date"`
	UpdatedDate     string    `json:"updated_date"`
	DownloadURL     string    `json:"download_url"`
	PlayerP2P       string    `json:"player_p2p"`
	PlayerCast      string    `json:"player_cast"`
	PlayerTurboVIP  string    `json:"player_turbovip"`
	PlayerHydrax    string    `json:"player_hydrax"`
	Type            string    `json:"type"`
	Episodes        []Episode `json:"episodes"`
}

type Episode struct {
	Title string `json:"title"`
	URL   string `json:"url"`
}

type Response struct {
	Success bool        `json:"success"`
	Data    interface{} `json:"data"`
	Error   string      `json:"error,omitempty"`
}

type Genre struct {
	Name string `json:"name"`
	URL  string `json:"url"`
	Slug string `json:"slug"`
}

type Year struct {
	Year string `json:"year"`
	URL  string `json:"url"`
}

type SeriesCategory struct {
	Name string `json:"name"`
	URL  string `json:"url"`
	Slug string `json:"slug"`
}

// ==========================================
// SCRAPER HALAMAN LIST
// ==========================================

func scrapeFilms(targetURL string) ([]Film, error) {
	client := &http.Client{}
	req, err := http.NewRequest("GET", targetURL, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36")

	res, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()

	doc, err := goquery.NewDocumentFromReader(res.Body)
	if err != nil {
		return nil, err
	}

	seasonRegex := regexp.MustCompile(`(S\.\d+)`)
	var films []Film

	doc.Find("div.widget[data-type]").Each(func(i int, widget *goquery.Selection) {
		category, _ := widget.Attr("data-type")
		categoryTitle := widget.Find("div.header h2").Text()

		widget.Find("li.slider").Each(func(j int, slider *goquery.Selection) {
			f := Film{
				Category:      category,
				CategoryTitle: strings.TrimSpace(categoryTitle),
			}

			f.Title = slider.Find("h3.poster-title").Text()
			f.Genre = strings.TrimSpace(slider.Find("div.genre").Text())

			if srcset, exists := slider.Find("picture source[type='image/webp']").Attr("srcset"); exists {
				f.PosterURL = srcset
			} else {
				f.PosterURL, _ = slider.Find("picture img").Attr("src")
			}

			f.Rating = strings.TrimSpace(slider.Find("span.rating").Text())
			f.Year = strings.TrimSpace(slider.Find("span.year").Text())

			durationText := strings.TrimSpace(slider.Find("span.duration").Not("[itemprop]").Text())
			if seasonMatch := seasonRegex.FindString(durationText); seasonMatch != "" {
				f.Season = seasonMatch
				f.Duration = strings.TrimSpace(seasonRegex.ReplaceAllString(durationText, ""))
			} else {
				f.Duration = durationText
			}

			episodeText := strings.TrimSpace(slider.Find("span.episode").Text())
			if epsRegex := regexp.MustCompile(`EPS\D*(\d+)`); epsRegex.MatchString(episodeText) {
				matches := epsRegex.FindStringSubmatch(episodeText)
				if len(matches) > 1 {
					f.Episode = matches[1]
				}
			}

			if href, exists := slider.Find("a").Attr("href"); exists {
				f.URL = href
				if !strings.HasPrefix(href, "http") {
					// Detect if this is a series based on category or metadata
					isSeries := strings.Contains(strings.ToLower(categoryTitle), "series") ||
						strings.Contains(strings.ToLower(categoryTitle), "drakor") ||
						f.Season != "" || f.Episode != ""

					// Series from homepage should use nontondrama.my
					if isSeries {
						f.URL = "https://tv1.nontondrama.my" + href
					} else {
						u, _ := url.Parse(targetURL)
						f.URL = u.Scheme + "://" + u.Host + href
					}
				}
			}

			films = append(films, f)
		})
	})
	return films, nil
}

// ==========================================
// SCRAPER HALAMAN GENRE (Schema.org structure) dengan PAGINATION
// ==========================================

func getTotalPages(doc *goquery.Document) int {
	// Cari teks "Halaman X dari Y total halaman" di semua h3 tags
	totalPages := 1

	doc.Find("h3").Each(func(i int, h3 *goquery.Selection) {
		text := strings.TrimSpace(h3.Text())
		// Pattern: "Halaman 1 dari 1102 total halaman"
		re := regexp.MustCompile(`Halaman\s+\d+\s+dari\s+(\d+)`)
		matches := re.FindStringSubmatch(text)
		if len(matches) > 1 {
			if pages, err := strconv.Atoi(matches[1]); err == nil {
				totalPages = pages
				log.Printf("🔍 Found pagination text: '%s' -> %d pages", text, pages)
			}
		}
	})

	return totalPages
}

func parseGenrePage(doc *goquery.Document, baseURL string) []Film {
	var films []Film

	// Halaman genre menggunakan article dengan schema.org
	doc.Find("article[itemtype='https://schema.org/Movie'], article[itemtype='https://schema.org/TVSeries']").Each(func(i int, article *goquery.Selection) {
		f := Film{}

		// Title dari h3
		f.Title = strings.TrimSpace(article.Find("h3").Text())

		// URL
		if href, exists := article.Find("a[itemprop='url']").Attr("href"); exists {
			f.URL = href
			if !strings.HasPrefix(href, "http") {
				f.URL = baseURL + href
			}
		}

		// Poster - prioritas WebP
		if srcset, exists := article.Find("picture source[type='image/webp']").Attr("srcset"); exists {
			f.PosterURL = srcset
		} else if src, exists := article.Find("picture img").Attr("src"); exists {
			f.PosterURL = src
		}

		// Genre dari meta tag
		if genre, exists := article.Find("meta[itemprop='genre']").Attr("content"); exists {
			f.Genre = genre
		}

		// Rating
		f.Rating = strings.TrimSpace(article.Find("span.rating").Text())

		// Year
		f.Year = strings.TrimSpace(article.Find("span.year").Text())

		// Duration
		if duration := article.Find("span[itemprop='duration']"); duration.Length() > 0 {
			f.Duration = strings.TrimSpace(duration.Text())
		}

		// Episode (untuk series)
		episodeText := strings.TrimSpace(article.Find("span.episode").Text())
		if episodeText != "" {
			if epsRegex := regexp.MustCompile(`EPS?\s*(\d+)`); epsRegex.MatchString(episodeText) {
				matches := epsRegex.FindStringSubmatch(episodeText)
				if len(matches) > 1 {
					f.Episode = matches[1]
				}
			}
		}

		// Season
		seasonRegex := regexp.MustCompile(`S\.(\d+)`)
		allText := article.Text()
		if seasonMatch := seasonRegex.FindStringSubmatch(allText); len(seasonMatch) > 1 {
			f.Season = "S." + seasonMatch[1]
		}

		// Category dari URL genre
		f.Category = "genre"
		f.CategoryTitle = "Genre Films"

		if f.Title != "" && f.URL != "" {
			films = append(films, f)
		}
	})

	return films
}

// Response untuk genre endpoint dengan metadata pagination
type GenreResponse struct {
	Success      bool   `json:"success"`
	Data         []Film `json:"data"`
	CurrentPage  int    `json:"currentPage"`
	TotalPages   int    `json:"totalPages"`
	TotalFilms   int    `json:"totalFilms"`
	FilmsPerPage int    `json:"filmsPerPage"`
}

// ==========================================
// SCRAPER GENRE LIST
// ==========================================

func scrapeGenres(baseURL string) ([]Genre, error) {
	targetURL := baseURL + "/genre/"
	log.Printf("🎭 Scraping genres from: %s", targetURL)

	client := &http.Client{}
	req, err := http.NewRequest("GET", targetURL, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36")

	res, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()

	doc, err := goquery.NewDocumentFromReader(res.Body)
	if err != nil {
		return nil, err
	}

	var genres []Genre
	seenURLs := make(map[string]bool)

	// Cari semua link genre
	doc.Find("a[href*='/genre/']").Each(func(i int, s *goquery.Selection) {
		href, exists := s.Attr("href")
		if !exists {
			return
		}

		// Skip jika ada /page/ (pagination)
		if strings.Contains(href, "/page/") {
			return
		}

		// Pastikan href mengandung /genre/
		if !strings.Contains(href, "/genre/") {
			return
		}

		// Normalize URL
		fullURL := href
		if !strings.HasPrefix(href, "http") {
			u, _ := url.Parse(baseURL)
			fullURL = u.Scheme + "://" + u.Host + href
		}

		// Skip duplikat
		if seenURLs[fullURL] {
			return
		}
		seenURLs[fullURL] = true

		genreName := strings.TrimSpace(s.Text())
		if genreName == "" {
			return
		}

		// Ekstrak slug dari URL (misal: /genre/action/ -> action)
		parts := strings.Split(strings.Trim(href, "/"), "/")
		slug := ""
		if len(parts) > 0 {
			slug = parts[len(parts)-1]
		}

		genres = append(genres, Genre{
			Name: genreName,
			URL:  fullURL,
			Slug: slug,
		})
	})

	log.Printf("✅ Found %d genres", len(genres))
	return genres, nil
}

// ==========================================
// SCRAPER YEAR LIST
// ==========================================

func scrapeYears(baseURL string) ([]Year, error) {
	targetURL := baseURL + "/year/"
	log.Printf("🎬 Scraping years from: %s", targetURL)

	client := &http.Client{}
	req, err := http.NewRequest("GET", targetURL, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36")

	res, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()

	doc, err := goquery.NewDocumentFromReader(res.Body)
	if err != nil {
		return nil, err
	}

	var years []Year
	seenURLs := make(map[string]bool)
	yearRegex := regexp.MustCompile(`/year/(\d{4})/?`)

	doc.Find("a[href*='/year/']").Each(func(i int, s *goquery.Selection) {
		href, exists := s.Attr("href")
		if !exists {
			return
		}

		// Skip jika ada /page/ (pagination)
		if strings.Contains(href, "/page/") {
			return
		}

		// Pastikan href mengandung /year/
		if !strings.Contains(href, "/year/") {
			return
		}

		// Normalize URL
		fullURL := href
		if !strings.HasPrefix(href, "http") {
			u, _ := url.Parse(baseURL)
			fullURL = u.Scheme + "://" + u.Host + href
		}

		// Skip duplikat
		if seenURLs[fullURL] {
			return
		}
		seenURLs[fullURL] = true

		// Extract year dari URL
		matches := yearRegex.FindStringSubmatch(fullURL)
		if len(matches) < 2 {
			return
		}

		yearNum := matches[1]

		years = append(years, Year{
			Year: yearNum,
			URL:  fullURL,
		})
	})

	// Sort dari tahun terbaru ke terlama
	sort.Slice(years, func(i, j int) bool {
		return years[i].Year > years[j].Year
	})

	log.Printf("✅ Found %d years", len(years))
	return years, nil
}

// Scrape Series Categories dari dropdown menu
func scrapeSeriesCategories(baseURL string) ([]SeriesCategory, error) {
	// URL series: https://tv1.nontondrama.my
	log.Printf("📺 Scraping series categories from: %s", baseURL)

	client := &http.Client{}
	req, err := http.NewRequest("GET", baseURL, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36")

	res, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()

	doc, err := goquery.NewDocumentFromReader(res.Body)
	if err != nil {
		return nil, err
	}

	var categories []SeriesCategory
	seenURLs := make(map[string]bool)

	// Cari dropdown "Series"
	doc.Find("a.dropdown-toggle").Each(func(i int, s *goquery.Selection) {
		text := strings.TrimSpace(s.Text())
		if strings.Contains(strings.ToLower(text), "series") {
			// Cari dropdown menu nya
			parent := s.Parent()
			parent.Find("div.dropdown-menu a").Each(func(j int, link *goquery.Selection) {
				href, exists := link.Attr("href")
				if !exists || href == "#" {
					return
				}

				name := strings.TrimSpace(link.Text())
				if name == "" {
					return
				}

				// Normalize URL
				fullURL := href
				if !strings.HasPrefix(href, "http") {
					fullURL = baseURL + href
				}

				// Skip duplikat
				if seenURLs[fullURL] {
					return
				}
				seenURLs[fullURL] = true

				// Extract slug dari URL
				// Example: /series-ongoing/ -> slug: series-ongoing
				slug := ""
				if strings.Contains(fullURL, "/page/") {
					// Skip pagination links inside dropdown if any
					return
				}

				// Remove trailing slash for splitting
				cleanURL := strings.TrimRight(fullURL, "/")
				parts := strings.Split(cleanURL, "/")
				if len(parts) > 0 {
					slug = parts[len(parts)-1]
				}

				// Default slug dari name
				if slug == "" {
					slug = strings.ToLower(strings.ReplaceAll(name, " ", "-"))
				}

				categories = append(categories, SeriesCategory{
					Name: name,
					URL:  fullURL,
					Slug: slug,
				})
			})
		}
	})

	log.Printf("✅ Found %d series categories", len(categories))
	return categories, nil
}

// ==========================================
// SCRAPER HALAMAN DETAIL (FIXED)
// ==========================================

func scrapeFilmDetail(targetURL string) (FilmDetail, error) {
	log.Printf("🎬 Scraping detail from: %s", targetURL)

	client := &http.Client{}
	req, err := http.NewRequest("GET", targetURL, nil)
	if err != nil {
		return FilmDetail{}, err
	}
	req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36")

	res, err := client.Do(req)
	if err != nil {
		return FilmDetail{}, err
	}
	defer res.Body.Close()

	doc, err := goquery.NewDocumentFromReader(res.Body)
	if err != nil {
		return FilmDetail{}, err
	}

	d := FilmDetail{}

	// ===== JUDUL (H1 Tag) =====
	h1 := doc.Find("h1").First()
	if h1.Length() > 0 {
		titleText := h1.Text()
		// Bersihkan prefix/suffix yang tidak perlu
		titleText = strings.TrimSpace(titleText)
		titleText = strings.Replace(titleText, "Nonton ", "", 1)
		titleText = strings.Replace(titleText, " Sub Indo di Lk21", "", 1)
		d.TitleClean = titleText
		log.Printf("✅ Title: %s", d.TitleClean)
	}

	// ===== POSTER IMAGE (FIXED - SAMA DENGAN LOGIKA LIST) =====
	// Kosongkan dulu
	d.PosterURLDetail = ""

	// Cari container movie-info (tempat poster seharusnya berada)
	movieInfo := doc.Find("div.movie-info")
	if movieInfo.Length() > 0 {
		// Logika persis sama dengan scrapeFilms
		// Prioritas 1: WebP dari picture
		picture := movieInfo.Find("picture").First()
		if picture.Length() > 0 {
			srcset := picture.Find("source[type='image/webp']").First().AttrOr("srcset", "")
			if srcset != "" {
				d.PosterURLDetail = srcset
				log.Printf("✅ Poster (WebP): %s", d.PosterURLDetail)
			} else {
				// Fallback: img biasa dalam picture
				img := picture.Find("img").First()
				if img.Length() > 0 {
					d.PosterURLDetail = img.AttrOr("src", "")
					log.Printf("✅ Poster (img): %s", d.PosterURLDetail)
				}
			}
		}
	}

	// Fallback: jika container movie-info tidak ada, coba selector umum
	if d.PosterURLDetail == "" {
		fallbackSelectors := []string{
			"div.thumbook picture source[type='image/webp']",
			"div.mvici-left picture source[type='image/webp']",
			"div.mvicore picture source source[type='image/webp']",
			"img.poster-img",        // Last resort
			"img[itemprop='image']", // Last resort
		}

		for _, selector := range fallbackSelectors {
			elem := doc.Find(selector).First()
			if elem.Length() > 0 {
				srcset := elem.AttrOr("srcset", "")
				if srcset != "" {
					d.PosterURLDetail = srcset
					log.Printf("✅ Poster (fallback %s): %s", selector, d.PosterURLDetail)
					break
				}

				src := elem.AttrOr("src", "")
				if src != "" {
					d.PosterURLDetail = src
					log.Printf("✅ Poster (fallback %s): %s", selector, d.PosterURLDetail)
					break
				}
			}
		}
	}

	// Jika masih kosong, biarkan kosong - frontend akan pakai placeholder
	if d.PosterURLDetail == "" {
		log.Printf("⚠️ WARNING: Poster tidak ditemukan untuk %s", d.TitleClean)
	}

	// ===== INFO TAG (Rating, Quality, Resolution, Duration) =====
	doc.Find("div.info-tag span, span.info span").Each(func(i int, s *goquery.Selection) {
		text := strings.TrimSpace(s.Text())
		html, _ := s.Html()

		// Rating: cari yang punya icon star atau format angka desimal
		if strings.Contains(html, "fa-star") || (len(text) > 0 && strings.Contains(text, ".")) {
			if matched, _ := regexp.MatchString(`^\d+\.?\d*$`, text); matched {
				d.RatingDetail = text
				log.Printf("✅ Rating: %s", d.RatingDetail)
			}
		}

		// Quality
		upperText := strings.ToUpper(text)
		if upperText == "WEBDL" || upperText == "HD" || upperText == "SD" ||
			upperText == "CAM" || upperText == "TS" || upperText == "BLURAY" || upperText == "HDRIP" {
			d.Quality = text
			log.Printf("✅ Quality: %s", d.Quality)
		}

		// Resolution
		if strings.Contains(strings.ToLower(text), "p") && regexp.MustCompile(`\d+p`).MatchString(text) {
			d.Resolution = text
			log.Printf("✅ Resolution: %s", d.Resolution)
		}

		// Duration
		if strings.Contains(strings.ToLower(text), "h") && strings.Contains(strings.ToLower(text), "m") {
			d.Duration = text
			log.Printf("✅ Duration: %s", d.Duration)
		}
	})

	// ===== SYNOPSIS =====
	// Coba berbagai selector untuk synopsis
	synopsisSelectors := []string{
		"div.synopsis[data-full]",
		"div.synopsis",
		"div.entry-content p",
		"div.content p",
		"div.description",
	}

	for _, selector := range synopsisSelectors {
		if synopsis := doc.Find(selector).First(); synopsis.Length() > 0 {
			// Coba ambil dari attribute data-full dulu
			if fullText, exists := synopsis.Attr("data-full"); exists && fullText != "" {
				d.SynopsisFull = strings.TrimSpace(fullText)
				log.Printf("✅ Synopsis (from data-full): %d chars", len(d.SynopsisFull))
				break
			}
			// Kalau tidak ada, ambil text biasa
			if text := strings.TrimSpace(synopsis.Text()); text != "" {
				d.SynopsisFull = text
				log.Printf("✅ Synopsis (from text): %d chars", len(d.SynopsisFull))
				break
			}
		}
	}

	// ===== TAG LIST (Genres & Countries) =====
	var genres []string
	var countries []string

	doc.Find("div.tag-list a, div.tags a, a[rel='tag']").Each(func(i int, s *goquery.Selection) {
		href, _ := s.Attr("href")
		text := strings.TrimSpace(s.Text())

		if strings.Contains(href, "/genre/") {
			genres = append(genres, text)
		} else if strings.Contains(href, "/country/") {
			countries = append(countries, text)
		}
	})

	if len(genres) > 0 {
		d.GenresDetail = strings.Join(genres, ", ")
		log.Printf("✅ Genres: %s", d.GenresDetail)
	}
	if len(countries) > 0 {
		d.Countries = strings.Join(countries, ", ")
		log.Printf("✅ Countries: %s", d.Countries)
	}

	// ===== DETAIL INFO (Director, Actors, Release, etc) =====
	doc.Find("div.detail p, div.movie-info ul li, div.info-content p").Each(func(i int, s *goquery.Selection) {
		text := s.Text()

		// Director
		if strings.Contains(text, "Director:") || strings.Contains(text, "Sutradara:") {
			directors := s.Find("a").Map(func(i int, a *goquery.Selection) string {
				return strings.TrimSpace(a.Text())
			})
			if len(directors) > 0 {
				d.Director = strings.Join(directors, ", ")
				log.Printf("✅ Director: %s", d.Director)
			}
		}

		// Actors/Cast
		if strings.Contains(text, "Stars:") || strings.Contains(text, "Bintang") ||
			strings.Contains(text, "Cast:") || strings.Contains(text, "Pemain:") {
			actors := s.Find("a").Map(func(i int, a *goquery.Selection) string {
				return strings.TrimSpace(a.Text())
			})
			if len(actors) > 0 {
				d.Actors = strings.Join(actors, ", ")
				log.Printf("✅ Actors: %s", d.Actors)
			}
		}

		// Countries (backup jika belum dapat dari tag-list)
		if d.Countries == "" && (strings.Contains(text, "Country:") || strings.Contains(text, "Negara:")) {
			countryList := s.Find("a").Map(func(i int, a *goquery.Selection) string {
				return strings.TrimSpace(a.Text())
			})
			if len(countryList) > 0 {
				d.Countries = strings.Join(countryList, ", ")
			}
		}

		// Release Date
		if strings.Contains(text, "Release:") || strings.Contains(text, "Rilis:") {
			dateText := strings.TrimSpace(strings.Replace(text, "Release:", "", 1))
			dateText = strings.TrimSpace(strings.Replace(dateText, "Rilis:", "", 1))
			d.ReleaseDate = dateText
			log.Printf("✅ Release: %s", d.ReleaseDate)
		}

		// Votes
		if strings.Contains(text, "Votes:") {
			votesText := strings.TrimSpace(strings.Replace(text, "Votes:", "", 1))
			d.Votes = votesText
			log.Printf("✅ Votes: %s", d.Votes)
		}

		// Subtitle
		if strings.Contains(text, "Subtitle:") {
			subText := strings.TrimSpace(strings.Replace(text, "Subtitle:", "", 1))
			d.Subtitle = subText
			log.Printf("✅ Subtitle: %s", d.Subtitle)
		}
	})

	// ===== UPDATED DATE =====
	if updatedDate := doc.Find("span.date, time, span.updated").First().Text(); updatedDate != "" {
		d.UpdatedDate = strings.TrimSpace(updatedDate)
		log.Printf("✅ Updated: %s", d.UpdatedDate)
	}

	// ===== DOWNLOAD URL =====
	downloadSelectors := []string{
		"a.btn[title*='Download']",
		"a[href*='download']",
		"table.download a",
	}
	for _, selector := range downloadSelectors {
		if downloadURL, exists := doc.Find(selector).First().Attr("href"); exists {
			d.DownloadURL = downloadURL
			log.Printf("✅ Download URL: %s", d.DownloadURL)
			break
		}
	}

	// ===== PLAYER URLs =====
	doc.Find("div.player-options a[data-url], div.player-options a[data-server], ul#loadProviders a, iframe").Each(func(i int, s *goquery.Selection) {
		var playerURL string
		var serverName string

		// Dari attribute data-url
		if dataURL, exists := s.Attr("data-url"); exists {
			playerURL = dataURL
		}
		// Dari attribute src (iframe)
		if playerURL == "" {
			if src, exists := s.Attr("src"); exists {
				playerURL = src
			}
		}
		// Dari attribute href
		if playerURL == "" {
			if href, exists := s.Attr("href"); exists {
				playerURL = href
			}
		}

		// Get server name
		if server, exists := s.Attr("data-server"); exists {
			serverName = strings.ToLower(server)
		} else {
			serverName = strings.ToLower(playerURL)
		}

		// Map ke field yang sesuai
		if playerURL != "" {
			if strings.Contains(serverName, "p2p") {
				d.PlayerP2P = playerURL
				log.Printf("✅ Player P2P: %s", d.PlayerP2P)
			} else if strings.Contains(serverName, "cast") {
				d.PlayerCast = playerURL
				log.Printf("✅ Player Cast: %s", d.PlayerCast)
			} else if strings.Contains(serverName, "turbo") || strings.Contains(serverName, "vip") {
				d.PlayerTurboVIP = playerURL
				log.Printf("✅ Player TurboVIP: %s", d.PlayerTurboVIP)
			} else if strings.Contains(serverName, "hydrax") {
				// Force use of playeriframe.sbs
				u, err := url.Parse(playerURL)
				id := ""
				if err == nil {
					id = u.Query().Get("v")
					if id == "" {
						pathParts := strings.Split(strings.Trim(u.Path, "/"), "/")
						if len(pathParts) > 0 {
							id = pathParts[len(pathParts)-1]
						}
					}
				}

				if id != "" {
					d.PlayerHydrax = fmt.Sprintf("https://playeriframe.sbs/iframe/hydrax/%s", id)
				} else {
					d.PlayerHydrax = playerURL
				}
				log.Printf("✅ Player Hydrax: %s", d.PlayerHydrax)
			} else if d.PlayerP2P == "" {
				// Fallback: jika belum ada player, set sebagai P2P
				d.PlayerP2P = playerURL
				log.Printf("✅ Player (default/P2P): %s", d.PlayerP2P)
			}
		}
	})

	// ===== TYPE DETECTION =====
	// Default to movie
	d.Type = "movie"
	if typeMeta, exists := doc.Find("meta[property='og:type']").Attr("content"); exists {
		if strings.Contains(strings.ToLower(typeMeta), "series") || strings.Contains(strings.ToLower(typeMeta), "tv_show") {
			d.Type = "series"
		}
	}
	// Fallback check: if we have episodes or season data
	if doc.Find("script#season-data").Length() > 0 || doc.Find("ul.episode-list").Length() > 0 {
		d.Type = "series"
	}
	log.Printf("✅ Content Type: %s", d.Type)

	// ===== EPISODES (For Series) =====
	// Episodes are stored in a JSON script tag with id="season-data"
	doc.Find("script#season-data").Each(func(i int, script *goquery.Selection) {
		jsonData := strings.TrimSpace(script.Text())
		if jsonData == "" {
			return
		}

		// Parse JSON: {"1": [{"s":1,"episode_no":1,"title":"...","slug":"..."}], "2": [...]}
		var seasonData map[string][]struct {
			S         int    `json:"s"`
			EpisodeNo int    `json:"episode_no"`
			Title     string `json:"title"`
			Slug      string `json:"slug"`
		}

		if err := json.Unmarshal([]byte(jsonData), &seasonData); err != nil {
			log.Printf("⚠️ Warning: failed to parse season JSON: %v", err)
			return
		}

		// Get base URL from targetURL
		u, err := url.Parse(targetURL)
		var baseURL string
		if err == nil {
			baseURL = u.Scheme + "://" + u.Host
		}

		// Iterate through seasons and episodes
		for seasonNum := 1; seasonNum <= len(seasonData); seasonNum++ {
			seasonKey := fmt.Sprintf("%d", seasonNum)
			episodes, ok := seasonData[seasonKey]
			if !ok {
				continue
			}

			for _, ep := range episodes {
				episodeURL := ep.Slug
				if !strings.HasPrefix(episodeURL, "http") && baseURL != "" {
					episodeURL = baseURL + "/" + ep.Slug
				}

				d.Episodes = append(d.Episodes, Episode{
					Title: ep.Title,
					URL:   episodeURL,
				})
			}
		}
	})

	// Fallback Episode Scraping (if JSON failed or was empty)
	if len(d.Episodes) == 0 && d.Type == "series" {
		log.Println("⚠️ No episodes found in JSON, trying fallback scraping...")
		doc.Find("ul.episode-list li a, div.episode-list a").Each(func(i int, s *goquery.Selection) {
			title := strings.TrimSpace(s.Text())
			href, exists := s.Attr("href")
			if !exists {
				return
			}

			// Normalize URL
			fullURL := href
			if !strings.HasPrefix(href, "http") {
				u, _ := url.Parse(targetURL)
				fullURL = u.Scheme + "://" + u.Host + href
			}

			d.Episodes = append(d.Episodes, Episode{
				Title: title,
				URL:   fullURL,
			})
		})
	}

	if len(d.Episodes) > 0 {
		log.Printf("✅ Found %d episodes", len(d.Episodes))
	}

	return d, nil
}

// ==========================================
// MAIN SERVER & ROUTES
// ==========================================

func main() {
	app := fiber.New(fiber.Config{
		BodyLimit: 10 * 1024 * 1024,
	})

	// CORS Middleware
	app.Use(cors.New(cors.Config{
		AllowOrigins: "*",
		AllowHeaders: "Origin, Content-Type, Accept",
		AllowMethods: "GET, POST, PUT, DELETE, OPTIONS",
	}))

	// Logging Middleware
	app.Use(func(c *fiber.Ctx) error {
		log.Printf("📍 %s %s", c.Method(), c.Path())
		return c.Next()
	})

	// Health Check
	app.Get("/health", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{
			"status":  "ok",
			"service": "LK21 Scraper API",
		})
	})

	// Route 1: Get All Films (Home)
	app.Get("/api/films", func(c *fiber.Ctx) error {
		targetURL := "https://tv6.lk21official.cc/"
		log.Printf("🎬 Fetching films from: %s", targetURL)

		films, err := scrapeFilms(targetURL)
		if err != nil {
			log.Printf("❌ Error scraping films: %v", err)
			return c.Status(500).JSON(Response{
				Success: false,
				Error:   err.Error(),
			})
		}

		log.Printf("✅ Successfully scraped %d films", len(films))
		return c.JSON(Response{
			Success: true,
			Data:    films,
		})
	})

	// Route 2: Get Film Detail
	app.Get("/api/film/detail", func(c *fiber.Ctx) error {
		targetURL := c.Query("url")
		if targetURL == "" {
			return c.Status(400).JSON(Response{
				Success: false,
				Error:   "URL parameter required",
			})
		}

		// Decode URL
		decodedURL, err := url.QueryUnescape(targetURL)
		if err != nil {
			decodedURL = targetURL
		}

		log.Printf("🎬 Fetching detail for: %s", decodedURL)

		data, err := scrapeFilmDetail(decodedURL)
		if err != nil {
			log.Printf("❌ Error scraping detail: %v", err)
			return c.Status(500).JSON(Response{
				Success: false,
				Error:   err.Error(),
			})
		}

		log.Printf("✅ Successfully scraped detail for: %s", data.TitleClean)
		return c.JSON(Response{
			Success: true,
			Data:    data,
		})
	})

	// Route 3: Get All Genres
	app.Get("/api/genres", func(c *fiber.Ctx) error {
		baseURL := "https://tv6.lk21official.cc"
		log.Printf("🎭 Fetching genres from: %s", baseURL)

		genres, err := scrapeGenres(baseURL)
		if err != nil {
			log.Printf("❌ Error scraping genres: %v", err)
			return c.Status(500).JSON(Response{
				Success: false,
				Error:   err.Error(),
			})
		}

		log.Printf("✅ Successfully scraped %d genres", len(genres))
		return c.JSON(Response{
			Success: true,
			Data:    genres,
		})
	})

	// Route 4: Get Films by Genre (with pagination)
	app.Get("/api/genre/:slug", func(c *fiber.Ctx) error {
		slug := c.Params("slug")
		if slug == "" {
			return c.Status(400).JSON(Response{
				Success: false,
				Error:   "Genre slug required",
			})
		}

		// Get page parameter (default = 1)
		page := c.QueryInt("page", 1)
		if page < 1 {
			page = 1
		}

		baseURL := "https://tv6.lk21official.cc"
		var targetURL string

		if page == 1 {
			targetURL = fmt.Sprintf("%s/genre/%s/", baseURL, slug)
		} else {
			targetURL = fmt.Sprintf("%s/genre/%s/page/%d/", baseURL, slug, page)
		}

		log.Printf("🎬 Fetching films for genre '%s' page %d from: %s", slug, page, targetURL)

		// Fetch the page
		client := &http.Client{}
		req, err := http.NewRequest("GET", targetURL, nil)
		if err != nil {
			return c.Status(500).JSON(Response{
				Success: false,
				Error:   err.Error(),
			})
		}
		req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36")

		res, err := client.Do(req)
		if err != nil {
			log.Printf("❌ Error fetching page: %v", err)
			return c.Status(500).JSON(Response{
				Success: false,
				Error:   err.Error(),
			})
		}
		defer res.Body.Close()

		doc, err := goquery.NewDocumentFromReader(res.Body)
		if err != nil {
			return c.Status(500).JSON(Response{
				Success: false,
				Error:   err.Error(),
			})
		}

		// Get total pages
		totalPages := getTotalPages(doc)

		// Parse films from this page
		films := parseGenrePage(doc, baseURL)

		// Estimate films per page (biasanya ~25)
		filmsPerPage := len(films)
		if filmsPerPage == 0 {
			filmsPerPage = 25 // default estimate
		}
		totalFilms := totalPages * filmsPerPage

		log.Printf("✅ Page %d/%d: scraped %d films", page, totalPages, len(films))

		return c.JSON(GenreResponse{
			Success:      true,
			Data:         films,
			CurrentPage:  page,
			TotalPages:   totalPages,
			TotalFilms:   totalFilms,
			FilmsPerPage: filmsPerPage,
		})
	})

	// Route 5: Get All Years
	app.Get("/api/years", func(c *fiber.Ctx) error {
		baseURL := "https://tv6.lk21official.cc"
		log.Printf("🎬 Fetching all years...")

		years, err := scrapeYears(baseURL)
		if err != nil {
			log.Printf("❌ Error scraping years: %v", err)
			return c.Status(500).JSON(Response{
				Success: false,
				Error:   err.Error(),
			})
		}

		log.Printf("✅ Successfully scraped %d years", len(years))
		return c.JSON(Response{
			Success: true,
			Data:    years,
		})
	})

	// Route 6: Get Films by Year (with pagination)
	app.Get("/api/year/:year", func(c *fiber.Ctx) error {
		yearParam := c.Params("year")
		if yearParam == "" {
			return c.Status(400).JSON(Response{
				Success: false,
				Error:   "Year parameter required",
			})
		}

		// Get page parameter (default = 1)
		page := c.QueryInt("page", 1)
		if page < 1 {
			page = 1
		}

		baseURL := "https://tv6.lk21official.cc"
		var targetURL string

		if page == 1 {
			targetURL = fmt.Sprintf("%s/year/%s/", baseURL, yearParam)
		} else {
			targetURL = fmt.Sprintf("%s/year/%s/page/%d/", baseURL, yearParam, page)
		}

		log.Printf("🎬 Fetching films for year '%s' page %d from: %s", yearParam, page, targetURL)

		// Fetch the page
		client := &http.Client{}
		req, err := http.NewRequest("GET", targetURL, nil)
		if err != nil {
			return c.Status(500).JSON(Response{
				Success: false,
				Error:   err.Error(),
			})
		}
		req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36")

		res, err := client.Do(req)
		if err != nil {
			log.Printf("❌ Error fetching page: %v", err)
			return c.Status(500).JSON(Response{
				Success: false,
				Error:   err.Error(),
			})
		}
		defer res.Body.Close()

		doc, err := goquery.NewDocumentFromReader(res.Body)
		if err != nil {
			return c.Status(500).JSON(Response{
				Success: false,
				Error:   err.Error(),
			})
		}

		// Get total pages
		totalPages := getTotalPages(doc)

		// Parse films from this page
		films := parseGenrePage(doc, baseURL)

		// Estimate films per page (biasanya ~25)
		filmsPerPage := len(films)
		if filmsPerPage == 0 {
			filmsPerPage = 25 // default estimate
		}
		totalFilms := totalPages * filmsPerPage

		log.Printf("✅ Page %d/%d: scraped %d films", page, totalPages, len(films))

		return c.JSON(GenreResponse{
			Success:      true,
			Data:         films,
			CurrentPage:  page,
			TotalPages:   totalPages,
			TotalFilms:   totalFilms,
			FilmsPerPage: filmsPerPage,
		})
	})

	// Route 7: Get Series Categories
	app.Get("/api/series-categories", func(c *fiber.Ctx) error {
		baseURL := "https://tv1.nontondrama.my"
		log.Printf("📺 Fetching series categories from: %s", baseURL)

		categories, err := scrapeSeriesCategories(baseURL)
		if err != nil {
			log.Printf("❌ Error scraping series categories: %v", err)
			return c.Status(500).JSON(Response{
				Success: false,
				Error:   err.Error(),
			})
		}

		log.Printf("✅ Successfully scraped %d series categories", len(categories))
		return c.JSON(Response{
			Success: true,
			Data:    categories,
		})
	})

	// Route 8: Get Series by Category (with pagination)
	app.Get("/api/series/:slug", func(c *fiber.Ctx) error {
		slug := c.Params("slug")
		if slug == "" {
			return c.Status(400).JSON(Response{
				Success: false,
				Error:   "Series slug required",
			})
		}

		// Get page parameter (default = 1)
		page := c.QueryInt("page", 1)
		if page < 1 {
			page = 1
		}

		// Base URL for series
		baseURL := "https://tv1.nontondrama.my"
		var targetURL string

		// Construct URL
		if page == 1 {
			targetURL = fmt.Sprintf("%s/%s", baseURL, slug)
		} else {
			targetURL = fmt.Sprintf("%s/%s/page/%d", baseURL, slug, page)
		}

		log.Printf("📺 Fetching series for '%s' page %d from: %s", slug, page, targetURL)

		// Fetch the page
		client := &http.Client{}
		req, err := http.NewRequest("GET", targetURL, nil)
		if err != nil {
			return c.Status(500).JSON(Response{
				Success: false,
				Error:   err.Error(),
			})
		}
		req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36")

		res, err := client.Do(req)
		if err != nil {
			log.Printf("❌ Error fetching page: %v", err)
			return c.Status(500).JSON(Response{
				Success: false,
				Error:   err.Error(),
			})
		}
		defer res.Body.Close()

		doc, err := goquery.NewDocumentFromReader(res.Body)
		if err != nil {
			return c.Status(500).JSON(Response{
				Success: false,
				Error:   err.Error(),
			})
		}

		// Get total pages
		totalPages := getTotalPages(doc)

		// Parse films (series) from this page
		films := parseGenrePage(doc, baseURL)

		// Fallback: Jika parseGenrePage return 0, coba parsing style widget/slider
		if len(films) == 0 {
			doc.Find("div.widget li.slider").Each(func(i int, slider *goquery.Selection) {
				f := Film{
					Category:      slug,
					CategoryTitle: slug,
				}

				f.Title = slider.Find("h3.poster-title").Text()
				if f.Title == "" {
					f.Title = slider.Find("h2.poster-title").Text()
				}

				if srcset, exists := slider.Find("picture source[type='image/webp']").Attr("srcset"); exists {
					f.PosterURL = srcset
				} else {
					f.PosterURL, _ = slider.Find("picture img").Attr("src")
				}

				f.Rating = strings.TrimSpace(slider.Find("span.rating").Text())
				f.Year = strings.TrimSpace(slider.Find("span.year").Text())
				f.Episode = strings.TrimSpace(slider.Find("span.episode").Text())

				if href, exists := slider.Find("a").Attr("href"); exists {
					f.URL = href
					if !strings.HasPrefix(href, "http") {
						f.URL = baseURL + href
					}
				}

				if f.Title != "" {
					films = append(films, f)
				}
			})
		}

		// Estimate films per page
		filmsPerPage := len(films)
		if filmsPerPage == 0 {
			filmsPerPage = 20 // default
		}
		totalFilms := totalPages * filmsPerPage

		log.Printf("✅ Page %d/%d: scraped %d series", page, totalPages, len(films))

		return c.JSON(GenreResponse{
			Success:      true,
			Data:         films,
			CurrentPage:  page,
			TotalPages:   totalPages,
			TotalFilms:   totalFilms,
			FilmsPerPage: filmsPerPage,
		})
	})

	// Route 9: Get all films by category title
	app.Get("/api/category/:categoryTitle", func(c *fiber.Ctx) error {
		categoryTitle := c.Params("categoryTitle")
		if categoryTitle == "" {
			return c.Status(400).JSON(Response{
				Success: false,
				Error:   "Category title required",
			})
		}

		// Decode URL-encoded title
		decodedTitle, err := url.QueryUnescape(categoryTitle)
		if err != nil {
			decodedTitle = categoryTitle
		}

		// Get page number from query param
		pageParam := c.Query("page", "1")
		page, _ := strconv.Atoi(pageParam)
		if page < 1 {
			page = 1
		}

		log.Printf("🎬 Fetching page %d for category: %s", page, decodedTitle)

		baseURL := "https://tv6.lk21official.cc/"
		client := &http.Client{}
		var categoryURL string

		// Hardcoded mappings for specific categories
		switch strings.ToLower(decodedTitle) {
		case "rekomendasi untukmu":
			categoryURL = "https://tv6.lk21official.cc/rekomendasi-film-pintar"
		case "series unggulan":
			categoryURL = "https://series.lk21.de/top-series-today"
		case "series update":
			categoryURL = "https://series.lk21.de/series-update"
		case "maraton drakor":
			categoryURL = "https://tv6.lk21official.cc/maraton-drakor"
		}

		if categoryURL == "" {
			// First, scrape homepage to find the category URL from "See All" link
			req, err := http.NewRequest("GET", baseURL, nil)
			if err != nil {
				return c.Status(500).JSON(Response{
					Success: false,
					Error:   err.Error(),
				})
			}
			req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36")

			res, err := client.Do(req)
			if err != nil {
				return c.Status(500).JSON(Response{
					Success: false,
					Error:   err.Error(),
				})
			}
			defer res.Body.Close()

			doc, err := goquery.NewDocumentFromReader(res.Body)
			if err != nil {
				return c.Status(500).JSON(Response{
					Success: false,
					Error:   err.Error(),
				})
			}

			// Find the widget with matching category title and get its "See All" URL
			doc.Find("div.widget[data-type]").Each(func(i int, widget *goquery.Selection) {
				widgetTitle := strings.TrimSpace(widget.Find("div.header h2").Text())
				if strings.EqualFold(widgetTitle, decodedTitle) {
					// Find the "See All" link
					if seeAllHref, exists := widget.Find("div.header a").Attr("href"); exists {
						if !strings.HasPrefix(seeAllHref, "http") {
							u, _ := url.Parse(baseURL)
							categoryURL = u.Scheme + "://" + u.Host + seeAllHref
						} else {
							categoryURL = seeAllHref
						}
					}
				}
			})
		}

		// If no category URL found, return all films from homepage with matching category_title
		if categoryURL == "" {
			log.Printf("⚠️ No category URL found, returning films from homepage")
			films, err := scrapeFilms(baseURL)
			if err != nil {
				return c.Status(500).JSON(Response{
					Success: false,
					Error:   err.Error(),
				})
			}

			// Filter by category title
			var categoryFilms []Film
			for _, film := range films {
				if film.CategoryTitle == decodedTitle {
					categoryFilms = append(categoryFilms, film)
				}
			}

			return c.JSON(Response{
				Success: true,
				Data:    categoryFilms,
			})
		}

		log.Printf("📍 Category URL found: %s", categoryURL)
		log.Printf("📄 Fetching page %d for category: %s", page, decodedTitle)

		// Construct URL for the specific page
		var pageURL string
		if page == 1 {
			pageURL = categoryURL
		} else {
			// Add /page/N/ to the URL
			pageURL = strings.TrimRight(categoryURL, "/") + fmt.Sprintf("/page/%d/", page)
		}

		pageReq, err := http.NewRequest("GET", pageURL, nil)
		if err != nil {
			return c.Status(500).JSON(Response{
				Success: false,
				Error:   "Failed to create request: " + err.Error(),
			})
		}
		pageReq.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36")

		pageRes, err := client.Do(pageReq)
		if err != nil {
			return c.Status(500).JSON(Response{
				Success: false,
				Error:   "Failed to fetch page: " + err.Error(),
			})
		}
		defer pageRes.Body.Close()

		if pageRes.StatusCode != 200 {
			return c.Status(pageRes.StatusCode).JSON(Response{
				Success: false,
				Error:   fmt.Sprintf("Page returned status %d", pageRes.StatusCode),
			})
		}

		pageDoc, err := goquery.NewDocumentFromReader(pageRes.Body)
		if err != nil {
			return c.Status(500).JSON(Response{
				Success: false,
				Error:   "Failed to parse page: " + err.Error(),
			})
		}

		// Detect total pages from this page
		totalPages := getTotalPages(pageDoc)
		log.Printf("📊 Total pages detected: %d", totalPages)

		// Try to parse as genre page first (article structure)
		pageFilms := parseGenrePage(pageDoc, baseURL)

		// If no films found, try widget/slider structure
		if len(pageFilms) == 0 {
			pageDoc.Find("div.widget li.slider").Each(func(i int, slider *goquery.Selection) {
				f := Film{
					CategoryTitle: decodedTitle,
				}

				f.Title = slider.Find("h3.poster-title").Text()
				if f.Title == "" {
					f.Title = slider.Find("h2.poster-title").Text()
				}

				f.Genre = strings.TrimSpace(slider.Find("div.genre").Text())

				if srcset, exists := slider.Find("picture source[type='image/webp']").Attr("srcset"); exists {
					f.PosterURL = srcset
				} else {
					f.PosterURL, _ = slider.Find("picture img").Attr("src")
				}

				f.Rating = strings.TrimSpace(slider.Find("span.rating").Text())
				f.Year = strings.TrimSpace(slider.Find("span.year").Text())

				durationText := strings.TrimSpace(slider.Find("span.duration").Not("[itemprop]").Text())
				seasonRegex := regexp.MustCompile(`(S\\.\\d+)`)
				if seasonMatch := seasonRegex.FindString(durationText); seasonMatch != "" {
					f.Season = seasonMatch
					f.Duration = strings.TrimSpace(seasonRegex.ReplaceAllString(durationText, ""))
				} else {
					f.Duration = durationText
				}

				episodeText := strings.TrimSpace(slider.Find("span.episode").Text())
				if epsRegex := regexp.MustCompile(`EPS\\D*(\\d+)`); epsRegex.MatchString(episodeText) {
					matches := epsRegex.FindStringSubmatch(episodeText)
					if len(matches) > 1 {
						f.Episode = matches[1]
					}
				}

				if href, exists := slider.Find("a").Attr("href"); exists {
					f.URL = href
					if !strings.HasPrefix(href, "http") {
						f.URL = baseURL + href
					}
				}

				if f.Title != "" && f.URL != "" {
					pageFilms = append(pageFilms, f)
				}
			})
		}

		// Fallback: If no films found on category page (e.g. Rekomendasi Untukmu), scrape from homepage widget
		if len(pageFilms) == 0 && page == 1 {
			log.Printf("⚠️ No films found on category page, falling back to homepage widget for: %s", decodedTitle)

			hpReq, err := http.NewRequest("GET", baseURL, nil)
			if err == nil {
				hpReq.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36")
				hpRes, err := client.Do(hpReq)
				if err == nil {
					defer hpRes.Body.Close()
					hpDoc, err := goquery.NewDocumentFromReader(hpRes.Body)
					if err == nil {
						hpDoc.Find("div.widget").Each(func(i int, widget *goquery.Selection) {
							wTitle := strings.TrimSpace(widget.Find("div.header h2").Text())
							if strings.EqualFold(wTitle, decodedTitle) {
								log.Printf("✅ Found widget on homepage: %s", wTitle)
								widget.Find("article").Each(func(j int, article *goquery.Selection) {
									f := Film{}
									f.Title = article.Find("h1.title, h2.title, .title").Text()
									if f.Title == "" {
										f.Title = article.Find(".poster-title").Text()
									}

									if img, exists := article.Find("img").Attr("src"); exists {
										f.PosterURL = img
										if strings.Contains(f.PosterURL, "//") && !strings.HasPrefix(f.PosterURL, "http") {
											f.PosterURL = "https:" + f.PosterURL
										}
									}

									if u, exists := article.Find("a").Attr("href"); exists {
										f.URL = u
										if !strings.HasPrefix(f.URL, "http") {
											parsedBase, _ := url.Parse(baseURL)
											f.URL = parsedBase.Scheme + "://" + parsedBase.Host + f.URL
										}
									}

									f.Rating = article.Find(".rating").Text()
									f.Duration = article.Find(".duration").Text()

									if f.Title != "" && f.URL != "" {
										pageFilms = append(pageFilms, f)
									}
								})
							}
						})
					}
				}
			}
		}

		log.Printf("✅ Found %d films on page %d", len(pageFilms), page)

		// Return using GenreResponse format which supports pagination
		return c.JSON(GenreResponse{
			Success:      true,
			Data:         pageFilms,
			CurrentPage:  page,
			TotalPages:   totalPages,
			TotalFilms:   totalPages * 24, // Estimate
			FilmsPerPage: 24,
		})
	})

	// Route: Proxy for Player
	app.Get("/api/proxy", func(c *fiber.Ctx) error {
		targetURL := c.Query("url")
		if targetURL == "" {
			return c.Status(400).SendString("URL parameter required")
		}

		// Decode URL if needed
		decodedURL, err := url.QueryUnescape(targetURL)
		if err == nil {
			targetURL = decodedURL
		}

		log.Printf("🔄 Proxying to: %s", targetURL)

		// Create request (Force GET, ignore body for now as we are proxying a player view)
		req, err := http.NewRequest("GET", targetURL, nil)
		if err != nil {
			log.Printf("❌ Failed to create request: %v", err)
			return c.Status(500).SendString("Failed to create request")
		}

		// Set specific headers for Hydrax/Playeriframe
		// Set specific headers for Hydrax/Playeriframe to mimic a real browser
		req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36")
		req.Header.Set("Referer", "https://playeriframe.sbs/")
		req.Header.Set("Origin", "https://playeriframe.sbs")
		req.Header.Set("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7")
		req.Header.Set("Accept-Language", "en-US,en;q=0.9,id;q=0.8")
		req.Header.Set("Sec-Ch-Ua", `"Chromium";v="122", "Not(A:Brand";v="24", "Google Chrome";v="122"`)
		req.Header.Set("Sec-Ch-Ua-Mobile", "?0")
		req.Header.Set("Sec-Ch-Ua-Platform", `"Windows"`)
		req.Header.Set("Sec-Fetch-Dest", "iframe")
		req.Header.Set("Sec-Fetch-Mode", "navigate")
		req.Header.Set("Sec-Fetch-Site", "cross-site")
		req.Header.Set("Upgrade-Insecure-Requests", "1")
		req.Header.Set("Cache-Control", "max-age=0")
		req.Header.Set("Connection", "keep-alive")

		client := &http.Client{
			CheckRedirect: func(req *http.Request, via []*http.Request) error {
				return http.ErrUseLastResponse
			},
			Timeout: 30 * time.Second,
		}

		resp, err := client.Do(req)
		if err != nil {
			log.Printf("❌ Proxy request failed: %v", err)
			return c.Status(502).SendString("Proxy error: " + err.Error())
		}
		defer resp.Body.Close()

		log.Printf("✅ Proxy response status: %d", resp.StatusCode)

		// Copy safe headers only
		for _, header := range []string{"Content-Type", "Content-Length", "Cache-Control"} {
			if values, ok := resp.Header[header]; ok {
				for _, value := range values {
					c.Set(header, value)
				}
			}
		}

		// Override restrictive headers
		c.Set("X-Frame-Options", "ALLOWALL")
		c.Set("Content-Security-Policy", "")
		c.Set("X-Content-Security-Policy", "")
		c.Set("X-WebKit-CSP", "")
		c.Set("Access-Control-Allow-Origin", "*")

		c.Status(resp.StatusCode)
		io.Copy(c.Response().BodyWriter(), resp.Body)
		return nil
	})

	// Start Server
	port := ":5000"
	fmt.Printf("\n🚀 Server running on http://localhost%s\n", port)
	fmt.Println("   GET /api/series-categories")
	fmt.Println("   GET /api/series/:slug")
	fmt.Println("   GET /api/category/:categoryTitle")
	fmt.Println("   GET /api/proxy?url=<proxy_url>")
	fmt.Println()

	log.Fatal(app.Listen(port))
}
