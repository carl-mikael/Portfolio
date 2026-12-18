# Portfolio

Personal portfolio of Carl-Mikael Bergbom, game programmer. Plain HTML and CSS, no build step.

## Structure

```
index.html                 start page
projects/<name>/index.html one page per project
assets/css/site.css        all styles
assets/js/lightbox.js      click-to-enlarge for images (optional)
assets/img/                images
cv.pdf                     CV linked from every page
```

## Images

The two UPBEAT images (`upbeat-poster.jpg`, `upbeat-smart-bench.png`) are stored on Lovable's image server, not in the Lovable repo. Run this once from the repository root to download them:

```
sh fetch-images.sh
```

## Publishing on GitHub Pages

1. Push to GitHub.
2. In the repository, open Settings → Pages.
3. Under "Build and deployment", choose "Deploy from a branch", pick `main` and `/ (root)`, and save.

The site is then served at `https://carl-mikael.github.io/Portfolio/`. All links are relative, so it works under that path.

## Adding a project

Copy one of the folders in `projects/`, change the text and images, and add a card for it in `index.html`.
