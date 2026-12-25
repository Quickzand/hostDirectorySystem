const $ = (id) => document.getElementById(id);
const search = $("search");
const list = $("list");

const RECENT_COUNT = 4;
const ICONS = {
	html: "html", htm: "html", php: "php", txt: "txt", md: "txt", css: "css", js: "js",
	jpg: "image", jpeg: "image", png: "image", gif: "image", svg: "image", webp: "image",
};

let folder = { path: "", files: [] };
let loadId = 0;
let selected = null;

// Preferences survive a reload. Storage can be blocked, so never depend on it.
const settings = { sort: "name", reverse: false, view: "list", favorites: [] };
try {
	Object.assign(settings, JSON.parse(localStorage.getItem("hostDirectory")));
} catch {}

function saveSettings() {
	try {
		localStorage.setItem("hostDirectory", JSON.stringify(settings));
	} catch {}
}

/* The current folder lives in the address, e.g. #/GizmoSite/images,
   so back, forward, reload and bookmarks all work. */

const encodePath = (path) => path.split("/").map(encodeURIComponent).join("/");

function currentDirectory() {
	try {
		const path = decodeURIComponent(location.hash.slice(1)).replace(/\/+$/, "");
		return path && !path.startsWith("/") ? `/${path}` : path;
	} catch {
		return "";
	}
}

function goUp() {
	const directory = currentDirectory();
	if (directory) {
		location.hash = encodePath(directory.slice(0, directory.lastIndexOf("/"))) || "/";
	}
}

/* Loading */

async function getJson(endpoint, directory) {
	const response = await fetch(`${endpoint}?directory=${encodeURIComponent(directory)}`);
	const data = await response.json().catch(() => null);
	if (!response.ok || !data) {
		throw new Error(data?.error || `The server answered with an error (${response.status}).`);
	}
	return data;
}

async function load() {
	const id = ++loadId;
	const directory = currentDirectory();
	const title = directory.slice(directory.lastIndexOf("/") + 1) || "Localhost";
	$("currentDirectoryHeader").textContent = title;
	document.title = title;
	$("backButton").disabled = !directory;
	projectInfo.clear();
	try {
		const result = await getJson("getFiles.php", directory);
		if (id !== loadId) return; // a newer folder was opened meanwhile
		folder = result;
		render();
	} catch (error) {
		if (id !== loadId) return;
		folder = { path: "", files: [] };
		list.replaceChildren();
		selected = null;
		const offline = error instanceof TypeError;
		showMessage(offline ? "Can't reach Apache. Is it running?" : error.message);
	}
}

function showMessage(text) {
	$("message").textContent = text;
	$("message").hidden = !text;
}

/* Sorting */

const byName = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true });
const comparisons = {
	name: byName,
	date: (a, b) => b.modified - a.modified,
	size: (a, b) => (b.size ?? -1) - (a.size ?? -1), // folders have no size, so they go last
	type: (a, b) => b.type.localeCompare(a.type) || extension(a).localeCompare(extension(b)),
};

function sorted(files) {
	const compare = comparisons[settings.sort] ?? byName;
	const result = [...files].sort((a, b) => compare(a, b) || byName(a, b));
	return settings.reverse ? result.reverse() : result;
}

/* Drawing */

function element(tag, className, properties = {}, ...children) {
	const node = Object.assign(document.createElement(tag), properties);
	if (className) node.className = className;
	node.append(...children);
	return node;
}

function extension(file) {
	const dot = file.name.lastIndexOf(".");
	return file.type === "file" && dot > 0 ? file.name.slice(dot + 1).toLowerCase() : "";
}

function iconFor(file) {
	return `fileIcons/${file.type === "folder" ? "folder" : ICONS[extension(file)] ?? "file"}.png`;
}

function formatSize(bytes) {
	if (bytes === null) return "";
	const units = ["B", "KB", "MB", "GB"];
	let unit = 0;
	while (bytes >= 1000 && unit < units.length - 1) {
		bytes /= 1000;
		unit++;
	}
	return `${unit && bytes < 10 ? bytes.toFixed(1) : Math.round(bytes)} ${units[unit]}`;
}

const formatDate = (seconds) => (seconds ? new Date(seconds * 1000).toLocaleDateString() : "");

function createActions(file, path) {
	const actions = element("div", "actions");
	if (file.hasSite) {
		actions.append(
			element("a", "action", { href: `${encodePath(path)}/`, title: `Open the ${file.name} site` }, "Open")
		);
	}
	const editor = element("a", "action", {
		href: `vscode://file${encodePath(`${folder.path}/${file.name}`)}`,
		title: "Open in VS Code",
	});
	editor.append(element("img", "", { src: "fileIcons/vs.png", alt: "Open in VS Code" }));
	actions.append(editor);

	if (file.type === "folder") {
		const favorite = settings.favorites.includes(path);
		const star = element("button", "action star", {
			type: "button",
			title: favorite ? "Remove from favorites" : "Add to favorites",
		}, favorite ? "★" : "☆");
		star.setAttribute("aria-label", `Favorite ${file.name}`);
		star.setAttribute("aria-pressed", favorite);
		star.addEventListener("click", () => {
			settings.favorites = favorite
				? settings.favorites.filter((entry) => entry !== path)
				: [...settings.favorites, path];
			saveSettings();
			render();
		});
		actions.append(star);
	}
	return actions;
}

function createItem(file, asCard) {
	const path = `${currentDirectory()}/${file.name}`;
	const link = element("a", "itemName", {
		href: file.type === "folder" ? `#${encodePath(path)}` : encodePath(path),
		title: file.name,
	}, file.name);
	const icon = element("img", "icon", { src: iconFor(file), alt: "" });
	const actions = createActions(file, path);

	if (!asCard) {
		return element("div", "item row", {}, icon, link, actions,
			element("span", "detail", {}, formatSize(file.size)),
			element("span", "detail", {}, formatDate(file.modified)));
	}

	const picture = file.preview
		? element("img", "screenshot", { src: file.preview, alt: "", loading: "lazy" })
		: icon;
	const languages = element("div", "meta", {}, file.type === "file" ? formatSize(file.size) : "");
	const git = element("div", "meta");
	const card = element("div", "item card", {},
		element("div", "thumbnail", {}, picture),
		element("div", "cardBody", {}, link, languages, git,
			element("div", "cardFooter", {}, formatDate(file.modified), actions)));
	if (file.type === "folder") {
		card.showInfo = () => showProjectInfo(path, languages, git);
		cardObserver.observe(card);
	}
	return card;
}

/* Languages and Git status are slower to work out, so only ask for cards on screen. */

const projectInfo = new Map();
const cardObserver = new IntersectionObserver((entries) => {
	for (const entry of entries) {
		if (entry.isIntersecting) {
			cardObserver.unobserve(entry.target);
			entry.target.showInfo();
		}
	}
});

async function showProjectInfo(path, languages, git) {
	if (!projectInfo.has(path)) projectInfo.set(path, getJson("projectInfo.php", path));
	try {
		const info = await projectInfo.get(path);
		languages.textContent = info.languages.join(" · ");
		if (info.git) {
			const { branch, changes, ahead, behind } = info.git;
			const state = [changes ? `${changes} uncommitted` : "clean"];
			if (ahead) state.push(`${ahead} to push`);
			if (behind) state.push(`${behind} to pull`);
			git.textContent = `${branch} · ${state.join(", ")}`;
			git.title = git.textContent;
			git.classList.toggle("changed", changes > 0);
		}
	} catch {
		languages.textContent = "Details unavailable";
	}
}

function addSection(title, files, asCards) {
	if (!files.length) return;
	const section = element("section");
	if (title) section.append(element("h2", "", {}, title));
	section.append(element("div", asCards ? "cards" : "rows", {}, ...files.map((file) => createItem(file, asCards))));
	list.append(section);
}

function render() {
	const filter = search.value.trim().toLowerCase();
	const cards = settings.view === "cards";
	const files = sorted(folder.files.filter((file) => file.name.toLowerCase().includes(filter)));

	$("sortBy").value = settings.sort;
	$("reverseButton").classList.toggle("flipped", settings.reverse);
	$("viewButton").textContent = cards ? "List" : "Cards";
	$("viewButton").title = cards ? "Show as a list" : "Show as cards";

	cardObserver.disconnect();
	list.replaceChildren();
	if (!currentDirectory() && !filter) {
		const folders = folder.files.filter((file) => file.type === "folder");
		const isFavorite = (file) => settings.favorites.includes(`/${file.name}`);
		const recent = folders.filter((file) => !isFavorite(file)).sort(comparisons.date);
		addSection("Favorites", folders.filter(isFavorite).sort(byName), true);
		addSection("Recently edited", recent.slice(0, RECENT_COUNT), true);
		addSection("Everything", files, cards);
	} else {
		addSection("", files, cards);
	}
	showMessage(files.length ? "" : filter ? `Nothing here matches "${search.value.trim()}".` : "This folder is empty.");
	select(list.querySelector(".item"));
}

/* Keyboard: type to search, arrows to move, Enter to open, ".." to go up. */

function select(item, scroll = false) {
	selected?.classList.remove("selected");
	selected = item;
	selected?.classList.add("selected");
	if (scroll) selected?.scrollIntoView({ block: "nearest" });
}

search.addEventListener("keydown", (event) => {
	if (event.key === "ArrowDown" || event.key === "ArrowUp") {
		event.preventDefault();
		const items = [...list.querySelectorAll(".item")];
		if (!items.length) return;
		const step = event.key === "ArrowDown" ? 1 : -1;
		select(items[(items.indexOf(selected) + step + items.length) % items.length], true);
	} else if (event.key === "Enter") {
		selected?.querySelector(".itemName").click();
	}
});

search.addEventListener("input", () => {
	if (search.value === "..") {
		search.value = "";
		if (currentDirectory()) return goUp();
	}
	render();
});

/* Buttons */

$("backButton").addEventListener("click", goUp);
$("refreshButton").addEventListener("click", load);
$("sortBy").addEventListener("change", (event) => {
	settings.sort = event.target.value;
	saveSettings();
	render();
});
$("reverseButton").addEventListener("click", () => {
	settings.reverse = !settings.reverse;
	saveSettings();
	render();
});
$("viewButton").addEventListener("click", () => {
	settings.view = settings.view === "cards" ? "list" : "cards";
	saveSettings();
	render();
});

window.addEventListener("hashchange", () => {
	search.value = "";
	search.focus();
	window.scrollTo(0, 0);
	load();
});

load();
