var currentDirectory = "";
var sortType = "name";
var isReverse = false;
var search = document.getElementById("search");

function listItemContainerConstructor(type, name, icon, options = {}) {
	const newListItem = $("<div></div>")
		.addClass("listItemContainer")
		.addClass(type);
	if (options.click) newListItem.click(options.click);

	const eventHandler =
		type === "folder" ? enterFolder : type === "file" ? openFile : null;
	if (eventHandler) newListItem.click(() => eventHandler(name));

	if (options.mouseover) newListItem.mouseover(options.mouseover);

	const leftSide = $("<div></div>").addClass("leftSide");
	const iconElement = $("<img>")
		.addClass("icon")
		.attr("src", icon || `fileIcons/${type}.png`);
	const itemName = $("<div></div>").addClass("itemName").text(name);
	const itemType = $("<div></div>").addClass("itemType").text(type);
	const modifyDate = $("<div></div>")
		.addClass("modifyDate")
		.text(options.modifyDate);
	const vsIcon = $("<img>")
		.addClass("vsIcon icon")
		.attr("src", "fileIcons/vs.png")
		.click((e) => {
			e.stopPropagation();
			openInVS(`..${currentDirectory}/${name}`);
		});

	leftSide.append(iconElement, itemName);
	newListItem.append(leftSide, itemType, modifyDate, vsIcon);

	return newListItem;
}

function openFile(fileName) {
	window.location = `${currentDirectory}/${fileName}`;
}

function fetchFiles(callback) {
	$.ajax({
		url: "getFiles.php",
		data: { directory: currentDirectory },
		success: function (data) {
			const files = JSON.parse(data)
				.slice(1)
				.sort(sortFunction(sortType, isReverse));
			callback(files);
		},
	});
}

function updateDirectory(action, name = "") {
	currentDirectory =
		action === "enter"
			? `${currentDirectory}/${name}`
			: currentDirectory.substring(0, currentDirectory.lastIndexOf("/"));
	search.value = "";
	resetList();
	const folderName =
		currentDirectory.substring(currentDirectory.lastIndexOf("/") + 1) ||
		"Localhost";
	$("#currentDirectoryHeader").text(folderName);
	fetchFiles(addListItems);
}

function resetList() {
	$("#list").empty();
	$("#backButton").toggle(currentDirectory !== "");
}

function addListItems(files) {
	$("#list").empty();
	files.forEach((file, index) => {
		const item = listItemContainerConstructor(file.type, file.name, file.icon, {
			modifyDate: file.modifyDate,
		});
		$("#list").append(item);
		if (index === 0) {
			$(item).addClass("selected"); // Automatically select the first item
		}
	});
}

function openInVS(path) {
	$.ajax({ url: "openInVS.php", data: { filePath: path } });
}

function sortFunction(type, reverse) {
	const sortings = {
		name: (a, b) => a.name.localeCompare(b.name),
		date: (a, b) => new Date(b.modifyDate) - new Date(a.modifyDate),
		type: (a, b) => a.type.localeCompare(b.type),
	};
	return (a, b) => (reverse ? sortings[type](b, a) : sortings[type](a, b));
}

function initSelectComponents() {
	document.querySelectorAll(".custom-select").forEach((select) => {
		const selectElement = select.getElementsByTagName("select")[0];
		const selectedDiv = document.createElement("DIV");
		selectedDiv.className = "select-selected";
		selectedDiv.innerHTML =
			selectElement.options[selectElement.selectedIndex].innerHTML;
		select.appendChild(selectedDiv);
		selectedDiv.addEventListener("click", function (e) {
			e.stopPropagation();
			closeAllSelect(this);
			this.nextSibling.classList.toggle("select-hide");
			this.classList.toggle("select-arrow-active");
		});

		const itemsDiv = document.createElement("DIV");
		itemsDiv.className = "select-items select-hide";
		Array.from(selectElement.options).forEach((option, index) => {
			if (index === 0) return;
			const optionDiv = document.createElement("DIV");
			optionDiv.innerHTML = option.innerHTML;
			optionDiv.addEventListener("click", function () {
				selectElement.selectedIndex = index;
				selectedDiv.innerHTML = this.innerHTML;
				this.parentNode
					.querySelectorAll(".same-as-selected")
					.forEach((el) => el.classList.remove("same-as-selected"));
				this.classList.add("same-as-selected");
				sortListHandler();
				selectedDiv.click();
			});
			itemsDiv.appendChild(optionDiv);
		});
		select.appendChild(itemsDiv);
	});
}

function closeAllSelect(except) {
	var allSelects = document.querySelectorAll(".select-items, .select-selected");
	allSelects.forEach((select) => {
		if (
			except !== select &&
			select.classList.contains("select-hide") === false
		) {
			select.classList.add("select-hide");
			select.previousElementSibling.classList.remove("select-arrow-active");
		}
	});
}

function sortListHandler() {
	// Assuming you have some sort of input or select element for sorting criteria:
	sortType = $("#sortBy").val(); // Update the sort type based on the user's selection
	isReverse = $("#reverse").is(":checked"); // Check if the list should be reversed

	// Fetch files again or sort the existing list based on the new criteria
	fetchFiles(function (files) {
		const sortedFiles = sortList(files, sortType, isReverse); // You'll need to define or update sortList function
		addListItems(sortedFiles); // Re-render the list with the sorted files
	});
}

function reverseList() {
	isReverse = !isReverse; // Toggle the reverse flag
	// Assuming you have a function to fetch and display the files
	fetchFiles(function (files) {
		const sortedFiles = sortList(files, sortType, isReverse); // Re-sort the list
		addListItems(sortedFiles); // Update the display
	});
}

function sortList(files, sortType, isReverse) {
	let sortedFiles = files.sort((a, b) => {
		switch (sortType) {
			case "name":
				return a.name.localeCompare(b.name);
			case "date":
				return new Date(b.modifyDate) - new Date(a.modifyDate); // Assuming you want the most recent dates first
			case "type":
				return a.type.localeCompare(b.type);
			default:
				return 0;
		}
	});

	if (isReverse) {
		sortedFiles.reverse();
	}

	return sortedFiles;
}

document.addEventListener("DOMContentLoaded", function () {
	initSelectComponents();
	fetchFiles(addListItems);
	document.addEventListener("click", closeAllSelect);
});

search.addEventListener("keydown", (e) => filterListItems(e));
$("#reverseButton").click(() => {
	isReverse = !isReverse;
	$("#reverseButton").toggleClass("flipped");
	resetList();
	fetchFiles(addListItems);
});

function filterListItems(e) {
	const filter = search.value.toUpperCase();
	const items = document.querySelectorAll(".listItemContainer");
	let firstVisibleSet = false;

	if (e.key === "ArrowDown" || e.key === "ArrowUp") {
		handleArrowNavigation(e);
		return;
	}

	if (filter === "..") {
		exitFolder();
		return;
	}

	if (e.key === "Enter") {
		const selected = document.querySelector(".listItemContainer.selected");
		if (selected) {
			selected.click();
		}
		return;
	}

	items.forEach((item) => {
		const match = item.innerText.toUpperCase().includes(filter);
		item.classList.toggle("hidden", !match);
		if (!firstVisibleSet && match) {
			item.classList.add("selected");
			firstVisibleSet = true;
		} else {
			item.classList.remove("selected");
		}
	});
}

function handleArrowNavigation(e) {
	if (e.key === "ArrowDown" || e.key === "ArrowUp") {
		const items = Array.from(
			document.querySelectorAll(".listItemContainer:not(.hidden)")
		);
		const currentSelected = document.querySelector(
			".listItemContainer.selected"
		);

		let currentIndex = items.indexOf(currentSelected);

		let newIndex = currentIndex;
		if (e.key === "ArrowDown") {
			newIndex = currentIndex >= items.length - 1 ? 0 : currentIndex + 1;
		} else if (e.key === "ArrowUp") {
			newIndex = currentIndex <= 0 ? items.length - 1 : currentIndex - 1;
		}

		if (currentSelected) {
			currentSelected.classList.remove("selected");
		}
		if (items[newIndex]) {
			items[newIndex].classList.add("selected");
			ensureVisible(items[newIndex]);
		}

		e.preventDefault(); // Stop the window from scrolling
	}
}

function ensureVisible(element) {
	const listRect = document.getElementById("list").getBoundingClientRect();
	const elementRect = element.getBoundingClientRect();

	if (elementRect.bottom > listRect.bottom) {
		element.scrollIntoView(false); // Align with bottom
	} else if (elementRect.top < listRect.top) {
		element.scrollIntoView(); // Align with top
	}
}

function enterFolder(name) {
	updateDirectory("enter", name);
}

function exitFolder() {
	if (currentDirectory !== "") {
		updateDirectory("exit"); // Move up in the directory tree
	}
}
