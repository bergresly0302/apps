
# FILE 1 OF 8: `11.md`

I would like your help in drafting project specifications for each feature.

I intend to build an offline map application. I have a list of companies, and I want to be able to add each one via an input form. Similar to Google Maps, clicking on a company’s marker should display its name, details, location, additional fields, and images. The application must support:

Adding companies with various data fields.

Mouse-wheel zooming.
Click-and-drag panning.
Zoom controls.
Full-screen mode.
Coordinate display.
Map rotation.
Scale indicator.
North arrow.
Data export in multiple formats.
Data import in multiple formats.


# 1. Project Overview

## 1.1 Project Description

Develop an offline-capable interactive mapping application that allows users to manage, visualize, search, and organize companies or other points of interest on a geographical map.

The application should provide functionality similar to Google Maps in terms of map navigation and marker interaction, while focusing on managing custom company information.

Users should be able to create company records through input forms, assign geographical coordinates, attach images, and display all registered companies as interactive markers on the map.

The application must operate without an internet connection after the necessary map data has been downloaded or imported.

## 1.2 Main Objectives

- Display geographical maps without requiring an internet connection.
- Add, edit, delete, and manage company records.
- Display companies as interactive map markers.
- Store detailed information and images for each company.
- Provide intuitive map navigation and visualization tools.
- Import and export company data in multiple formats.
- Preserve all data locally.

# 2. Feature Specifications

## Feature 1: Company Management

### 1.1 Add a Company

The application must provide an input form that allows users to register new companies.

The form should support the following fields:

**Basic information**
- Company name (required).
- Company category.
- Company description.
- Company website.
- Email address.
- Phone number.
- Contact person.
- Company logo.

**Location information**
- Country.
- City.
- Street address.
- Postal code.
- Latitude.
- Longitude.

**Additional information**
- Company identification number.
- Industry.
- Number of employees.
- Opening hours.
- Internal notes.
- Custom user-defined fields.

**Images and attachments**
- Upload multiple photographs.
- Upload company logos.
- Add image descriptions.
- Remove or replace uploaded images.

### 1.2 Form Behavior

- Required fields must be validated before saving.
- Latitude and longitude must be validated.
- Users must be able to enter coordinates manually.
- Users must be able to select a location directly on the map.
- The form must support editing existing records.
- The form must support cancelling an operation.
- The application must automatically save records to local storage or its local database.

### 1.3 Company Record Management

Users must be able to:
- Add companies.
- Edit company information.
- Delete companies.
- Duplicate existing records.
- Search for companies.
- Filter companies by category and other fields.

### 1.4 Acceptance Criteria

A company can be created, saved, edited, and deleted without an internet connection. Its information and images remain available after restarting the application.

---

## Feature 2: Interactive Map and Company Markers

### 2.1 Map Display

The application must display an interactive geographical map.

The map must support:
- Different zoom levels.
- Smooth map navigation.
- Company markers.
- Multiple markers displayed simultaneously.
- Automatic positioning of markers using company coordinates.

### 2.2 Company Markers

Each registered company must be represented by a marker.

Markers should support:
- Customizable icons.
- Different marker colors.
- Different icons based on company categories.
- Marker selection.
- Marker highlighting when selected.

### 2.3 Marker Interaction

When a user clicks on a company marker, a popup or information panel must appear.

The popup should display:

- Company name.
- Company logo or primary image.
- Company category.
- Short description.
- Address.
- Coordinates.
- Phone number.
- Email address.
- Website.
- Other available company fields.
- Associated images.

The popup must also provide actions:
- View full company details.
- Edit company.
- Delete company.
- Navigate to the company's location.
- Close the popup.

### 2.4 Acceptance Criteria

Every saved company with valid geographical coordinates must appear on the map. Selecting its marker must display the corresponding company information.

---

## Feature 3: Mouse-Wheel Zooming

### 3.1 Description

Users must be able to zoom in and out using the mouse scroll wheel.

### 3.2 Functional Requirements

- Scrolling upward must zoom in.
- Scrolling downward must zoom out.
- Zooming must be smooth.
- Zooming must preserve the geographical position beneath the mouse cursor whenever possible.
- The application must enforce minimum and maximum zoom levels.
- Zooming must not interfere with other map interactions.

### 3.3 Acceptance Criteria

Users can zoom continuously using the mouse wheel without requiring additional controls.

---

## Feature 4: Click-and-Drag Map Panning

### 4.1 Description

Users must be able to move around the map by clicking and dragging.

### 4.2 Functional Requirements

- Clicking and holding the left mouse button must activate map dragging.
- Moving the mouse must move the map accordingly.
- Releasing the mouse button must stop movement.
- Panning must be smooth and responsive.
- Panning must not accidentally select or move company markers.
- The application must support appropriate touch gestures if running on touch-enabled devices.

### 4.3 Acceptance Criteria

Users can freely navigate across the available map area using click-and-drag interaction.

---

## Feature 5: Zoom Controls

### 5.1 Description

The application must provide dedicated zoom controls.

### 5.2 Functional Requirements

Display:
- Zoom In (+) button.
- Zoom Out (-) button.

Optional functionality:
- Display current zoom level.
- Provide a reset zoom button.
- Provide a button to fit all company markers within the visible map area.

### 5.3 Acceptance Criteria

Users can change the map zoom level using dedicated buttons independently of mouse-wheel zooming.

---

## Feature 6: Full-Screen Mode

### 6.1 Description

Users must be able to expand the map to occupy the entire available screen.

### 6.2 Functional Requirements

- Provide a full-screen toggle button.
- Enter browser or application full-screen mode.
- Exit full-screen mode using the same button.
- Support the Escape key where supported by the platform.
- Keep map controls accessible in full-screen mode.
- Preserve the current map position, zoom, and rotation when entering or exiting full-screen mode.

### 6.3 Acceptance Criteria

Users can switch between normal and full-screen map views without losing their current map state.

---

## Feature 7: Coordinate Display

### 7.1 Description

The application must display geographical coordinates.

### 7.2 Functional Requirements

- Display the latitude and longitude of the current mouse cursor position.
- Update coordinates dynamically as the mouse moves over the map.
- Display the coordinates of a selected company marker.
- Allow users to copy coordinates.
- Support decimal degrees (DD).
- Optionally support degrees, minutes, and seconds (DMS).
- Allow manual coordinate entry when creating or editing a company.

### 7.3 Display Format

Example:

Latitude: 42.6977

Longitude: 23.3219

### 7.4 Acceptance Criteria

Coordinates are displayed accurately and updated in real time when the cursor moves over the map.

---

## Feature 8: Map Rotation

### 8.1 Description

Users must be able to rotate the map independently of its geographical position and zoom level.

### 8.2 Functional Requirements

- Provide clockwise rotation.
- Provide counterclockwise rotation.
- Support rotation using dedicated buttons.
- Optionally support rotation through mouse gestures or keyboard shortcuts.
- Display the current rotation angle.
- Provide a reset rotation button that returns the map to north-up orientation.
- Preserve the geographical positions of markers during rotation.

### 8.3 Acceptance Criteria

The map can be rotated smoothly without changing company coordinates or losing marker alignment.

---

## Feature 9: Scale Indicator

### 9.1 Description

Display a dynamic map scale indicator.

### 9.2 Functional Requirements

- Display a graphical scale bar.
- Show the corresponding real-world distance.
- Automatically update when the zoom level changes.
- Support meters and kilometers.
- Maintain accuracy at different zoom levels.
- Account for map projection and latitude when calculating distances.

### 9.3 Acceptance Criteria

The scale indicator accurately represents the geographical distance corresponding to its displayed length.

---

## Feature 10: North Arrow / Compass

### 10.1 Description

Display a compass or north indicator on the map.

### 10.2 Functional Requirements

- Display an arrow pointing toward geographical north.
- Update the arrow orientation when the map is rotated.
- Provide an optional reset-to-north interaction.
- Keep the indicator visible in normal and full-screen modes.

### 10.3 Acceptance Criteria

The north arrow always indicates the correct geographical north direction, regardless of map rotation.

---

## Feature 11: Data Export

### 11.1 Description

Users must be able to export company records and associated geographical information into multiple file formats.

### 11.2 Supported Formats

**CSV**
- Export company records as tabular data.
- Include all supported company fields.
- Include latitude and longitude.

**Excel (XLSX)**
- Export company records into spreadsheets.
- Preserve field names and data structure.
- Support multiple worksheets if appropriate.

**JSON**
- Export complete company records.
- Preserve nested fields and custom attributes.
- Include image references or embedded images where appropriate.

**GeoJSON**
- Export geographical features.
- Represent companies as Point geometries.
- Include company attributes as feature properties.

**KML/KMZ**
- Export company locations for use in compatible geographical applications.
- Include marker names and descriptions.
- Support associated marker styles where possible.

### 11.3 Export Options

Users must be able to:
- Export all companies.
- Export selected companies.
- Export filtered results.
- Select the desired export format.
- Choose the export destination.
- Include or exclude specific fields where appropriate.
- Export associated images and attachments.



---

## Feature 12: Data Import

### 12.1 Description

Users must be able to import existing company information from external files.

### 12.2 Supported Formats

- CSV.
- XLSX.
- JSON.
- GeoJSON.
- KML.
- KMZ.

### 12.3 Import Workflow

1. User selects an import file.
2. Application analyzes the file.
3. Application identifies available fields.
4. User maps source fields to application fields.
5. Application validates the data.
6. Application displays an import preview.
7. User confirms the import.
8. Application imports valid records into the local database.

### 12.4 Import Validation

The application must:
- Validate geographical coordinates.
- Identify missing required fields.
- Detect duplicate records.
- Identify invalid data.
- Report records that cannot be imported.
- Allow users to review errors before completing the import.

### 12.5 Duplicate Management

When duplicate records are detected, users should be able to choose between:
- Skip duplicate records.
- Update existing records.
- Import as separate records.



# 3. General Application Requirements

## 3.1 Offline Functionality

The application must operate without an active internet connection.

All essential data must be stored locally, including:
- Company records.
- Geographical coordinates.
- Images and attachments.
- User preferences.
- Map data.

The application must not require an external API to display previously downloaded or imported map data.

## 3.2 Local Database

The application should use a local database, preferably SQLite.

The database must support:
- Company records.
- Custom fields.
- Image metadata and references.
- Categories.
- Geographical coordinates.
- Record creation and modification timestamps.



## 3.4 Performance

- Map interactions must remain responsive.
- Multiple company markers must be supported.
- The application should support large company datasets.
- Image loading should not block map interaction.
- Database operations should not freeze the user interface.

## 3.5 Data Integrity

- Company records must have unique internal identifiers.
- Deleting a company must not leave orphaned image files.
- Coordinates must be stored with sufficient precision.
- Import operations should support rollback or recovery from failure.
- The application should provide a local backup mechanism.

# 4. Initial Development Priorities

Recommended implementation order:

1. Local database and data model.
2. Offline map display.
3. Company creation and editing forms.
4. Company markers and information popups.
5. Map navigation and zoom controls.
6. Coordinate display and map rotation.
7. Scale indicator and north arrow.
8. Data import.
9. Data export.
10. Full-screen mode.
11. Performance optimization and testing.

# 5. Definition of a Successful Application

The application will be considered functionally complete when a user can:

1. Open the application without an internet connection.
2. View an available offline geographical map.
3. Add a company using an input form.
4. Assign geographical coordinates to that company.
5. Attach photographs and additional information.
6. See the company displayed as a marker.
7. Click the marker and view the complete company information.
8. Navigate the map using all supported controls.
9. Rotate the map and identify geographical north.
10. Import existing company datasets.
11. Export company datasets in supported formats.
12. Close and restart the application without losing previously saved data.




## **1.1 Main purpose**

Develop an offline-capable mapping and company management application that allows multiple users to:

- Create and manage company records.
- Define completely customizable company input forms.
- Display companies as interactive geographical markers.
- Store photographs, documents, and additional information.
- Navigate, rotate, zoom, and interact with geographical maps.
- Import and export geographical and tabular datasets.
- Work without a continuous internet connection.
- Share information between multiple users.
- Synchronize locally stored changes when internet connectivity becomes available.


## **1.3 Recommended technology stack**

| Component              | Recommended technology                    |
| ---------------------- | ----------------------------------------- |
| Frontend               | React + TypeScript                        |
| Desktop framework      | Tauri                                     |
| Web application        | Progressive Web App (PWA)                 |
| Map engine             | MapLibre GL JS                            |
| Local desktop database | SQLite                                    |
| Central database       | PostgreSQL + PostGIS                      |
| Backend API            | Python + FastAPI                          |
| Offline map storage    | MBTiles / GeoPackage                      |
| Image storage          | Local files + server object storage       |
| Synchronization        | REST API + synchronization engine         |
| Authentication         | Secure session/token-based authentication |
| Data validation        | JSON Schema                               |
| Coordinate reference   | WGS84 / EPSG:4326                         |



# **2. System architecture**

The application should be divided into five principal layers.

**1. User interface**

Company forms · Map · Search · Settings · Import/export

**2. Application services**

Company management · Dynamic forms · Validation · Permissions · GIS operations

**3. Data synchronization layer**

Offline queue · Conflict resolution · Upload · Download · Version tracking

**4A. Local storage**

SQLite · Map files · Images · Offline queue

**4B. Central storage**

PostgreSQL/PostGIS · Files · Users · Shared data

**5. External data sources**

Downloaded maps · Imported GeoPackages · MBTiles · CSV · Excel · GeoJSON · KML


## **2.2 Multi-user architecture**

Each user must have an individual account.

The system should support:

- Shared organization workspaces.
- Multiple users working on the same company database.
- User-specific permissions.
- Record creation and modification history.
- Synchronization between devices.
- Conflict detection.
- Centralized backup.

An important architectural distinction: multiple users working on separate offline copies will not automatically see one another's changes. Those changes must be synchronized through the central server when connectivity returns.


### **3.2 Field management**

Users must be able to:

1. Add new fields.
2. Delete existing fields.
3. Rename fields.
4. Change field labels.
5. Change field types.
6. Rearrange field order.
7. Group fields into sections.
8. Mark fields as required or optional.
9. Configure default values.
10. Configure validation rules.
11. Hide or display fields.
12. Duplicate existing fields.
13. Configure field descriptions and help text.
14. Configure field-specific permissions.

### **3.3 Supported field types**

The initial release must support the following types:

| Field type             | Description                       |
| ---------------------- | --------------------------------- |
| Short text             | Names, identifiers, codes         |
| Long text              | Descriptions and notes            |
| Integer                | Whole numbers                     |
| Decimal                | Financial values and measurements |
| Date                   | Calendar date                     |
| Time                   | Time value                        |
| Date and time          | Timestamp                         |
| Checkbox               | True/false                        |
| Single selection       | Dropdown with one choice          |
| Multiple selection     | Select multiple options           |
| Email                  | Email address                     |
| Phone                  | Telephone number                  |
| Website                | URL                               |
| Image                  | Single or multiple photographs    |
| File attachment        | Documents and other files         |
| Geographic coordinates | Latitude and longitude            |
| Address                | Postal address                    |
| Color                  | Color selection                   |
| Rating                 | Numerical or star rating          |
| Relationship           | Reference another record          |
| Formula                | Calculated field                  |

The system should also support future custom field types through an extensible field component architecture.

### **3.4 Field configuration**

Every field should have the following configurable properties:

- Unique field ID.
- Internal field name.
- Display label.
- Field type.
- Description.
- Placeholder.
- Default value.
- Required status.
- Visibility.
- Editable status.
- Validation rules.
- Display order.
- Section assignment.
- Custom options, where applicable.


### **3.5 Form sections**

Users should be able to organize fields into sections.

For example:

- General information.
- Contact information.
- Location.
- Financial information.
- Business activities.
- Additional information.
- Photographs and documents.

Sections should support:

- Creating sections.
- Renaming sections.
- Deleting sections.
- Rearranging sections.
- Collapsing and expanding sections.




### **3.10 Acceptance criteria**

- Users can create an unlimited number of custom fields, subject to practical system resource limits.
- Users can add and remove fields.
- All supported field types can be configured.
- Field order can be changed.
- Fields can be grouped into sections.
- Existing data survives field renaming.
- Form changes do not destroy existing company records.
- Forms remain usable offline.
- Form definitions synchronize between authorized users.


### **4.3 Registration workflow**

1. User selects Add Company.
2. Application loads the current company form definition.
3. Application generates the corresponding input fields.
4. User enters company information.
5. User selects or specifies the geographical location.
6. User uploads photographs or attachments.
7. Application validates the information.
8. User saves the record.
9. Application creates the company record in the local database.
10. Application displays the company marker on the map.
11. Application queues the record for synchronization if offline.



### **4.5 Company record operations**

Every company record must support:

- Create.
- View.
- Edit.
- Delete.
- Duplicate.
- Archive.
- Restore.
- Search.
- Filter.
- Sort.
- Export.

### **4.6 Company photographs and attachments**

Users must be able to attach multiple files to each company.

Requirements:

- Support common image formats: JPG, JPEG, PNG, and WebP.
- Support PDF documents.
- Allow multiple attachments.
- Display image thumbnails.
- Open images in a larger viewer.
- Allow image descriptions.
- Allow image deletion.
- Preserve image metadata.
- Store images locally when offline.

The system should generate thumbnails to improve loading performance.

### **4.7 Company record structure**

A company record must contain:

| Property             | Purpose                                  |
| -------------------- | ---------------------------------------- |
| Company ID           | Unique internal identifier               |
| Form version ID      | Form structure used to create the record |
| Dynamic field values | User-defined company information         |
| Latitude             | Geographical latitude                    |
| Longitude            | Geographical longitude                   |
| Attachments          | Associated images and documents          |
| Created by           | User who created the record              |
| Created at           | Creation timestamp                       |
| Modified by          | Last modifying user                      |
| Modified at          | Last modification timestamp              |
| Sync status          | Local/server synchronization state       |

Latitude and longitude should also be represented as a geographical point in the GIS database.


### **5.2 Compact popup**

The popup should display:

- Company name.
- Main photograph or logo.
- Primary category, if configured.
- Short description, if configured.
- Address, if available.
- Selected important custom fields.
- Coordinates.

The popup should contain buttons for:

- View details.
- Edit.
- Delete.
- Close.



### **6.1 Functional requirements**

- Scroll upward to zoom in.
- Scroll downward to zoom out.
- Zoom smoothly.
- Use the cursor position as the preferred zoom anchor.
- Enforce minimum and maximum zoom levels.
- Maintain marker alignment during zooming.
- Avoid interfering with page scrolling when the map has focus.

### **6.2 Configurable settings**

- Mouse-wheel zoom enabled/disabled.
- Zoom sensitivity.
- Minimum zoom.
- Maximum zoom.
- Zoom animation duration.

### **6.3 Acceptance criteria**

Zooming works smoothly with the mouse wheel, without moving geographical markers away from their correct locations.

## **Feature 05 – Click-and-drag panning**

### **7.1 Functional requirements**

- Left-click and hold to drag the map.
- Move the map in the direction of mouse movement.
- Release to stop panning.
- Support smooth movement.
- Prevent accidental marker movement.
- Support touch-based panning on compatible devices.

### **7.2 Additional behavior**

- Optional inertia after releasing the mouse.
- Configurable drag sensitivity.
- Cursor changes to indicate dragging.
- Preserve current zoom and rotation.

### **7.3 Acceptance criteria**

The user can navigate the geographical map smoothly without losing marker positions.

## **Feature 06 – Zoom controls**

The map must include dedicated zoom controls.

| Control      | Function                    |
| ------------ | --------------------------- |
| +            | Zoom in                     |
| -            | Zoom out                    |
| Reset        | Restore default zoom        |
| Fit all      | Display all company markers |
| Current zoom | Display current zoom level  |

The Fit All function must calculate the geographical bounds of all currently visible companies.

It must account for marker sizes and map interface margins.

Users should be able to select whether Fit All applies to all companies or only filtered companies.

## **Feature 07 – Full-screen mode**

### **Functional requirements**

- Enter full-screen mode.
- Exit full-screen mode.
- Preserve map position.
- Preserve zoom.
- Preserve rotation.
- Maintain map controls.
- Maintain marker popups.
- Support Escape to exit where permitted.
- Adapt layout to the available screen size.

The application should distinguish between browser full-screen mode and a full-screen map panel within the application.

## **Feature 08 – Coordinate display**

### **Functional requirements**

The application must provide a coordinate display panel.

It must support:

1. Current mouse position.
2. Selected company coordinates.
3. Manually entered coordinates.
4. Coordinates copied to the clipboard.

Supported coordinate formats:

- Decimal Degrees (DD).
- Degrees, Minutes, Seconds (DMS).
- Optionally, Degrees and Decimal Minutes (DDM).

Default coordinate reference system: WGS84 (EPSG:4326).

Example:

**Coordinate display**

Latitude

# **42.6977°**

Longitude

# **23.3219°**

&#x20;Copy coordinates

Coordinates must update dynamically as the cursor moves across the map.

## **Feature 09 – Map rotation**

### **Functional requirements**

- Rotate clockwise.
- Rotate counterclockwise.
- Display current rotation angle.
- Reset to north-up orientation.
- Support keyboard shortcuts where appropriate.
- Preserve marker positions.
- Preserve geographic accuracy.
- Update the compass indicator.

The map rotation must be implemented using the map engine's native camera rotation functionality.

Rotation must not change the underlying geographical coordinates.

## **Feature 10 – Scale indicator**

### **Functional requirements**

Display a dynamic graphical scale bar.

The scale bar must:

- Update automatically when zoom changes.
- Reflect the current map projection.
- Account for latitude.
- Display meters and kilometers.
- Support different map rotation angles.
- Remain accurate at different zoom levels.

The system should use the map engine's scale calculations rather than a fixed pixel-to-distance conversion.

## **Feature 11 – North arrow / compass**

### **Functional requirements**

The map must display a north arrow.

The arrow must:

- Indicate geographical north.
- Rotate in response to map rotation.
- Be visible in full-screen mode.
- Support resetting map orientation when clicked.
- Remain correctly oriented when zooming or panning.

The north arrow and scale indicator should be positioned independently so that users can configure their placement.

## **Feature 12 – Data export**

Import/export module

### **12.1 Supported export formats**

| Format  | Purpose                          |
| ------- | -------------------------------- |
| CSV     | Tabular company data             |
| XLSX    | Excel spreadsheet                |
| JSON    | Complete structured data         |
| GeoJSON | Geographical point features      |
| KML     | Geographic data exchange         |
| KMZ     | Compressed KML                   |
| ZIP     | Complete dataset and attachments |

### **12.2 Export options**

Users must be able to export:

- All companies.
- Selected companies.
- Filtered companies.
- Companies from a particular category.
- Companies within a selected geographical area.
- All company information and attachments.

### **12.3 Dynamic field support**

The export engine must read the current form definition and include custom fields.

Field labels should be included in human-readable exports, while stable field identifiers should be preserved in structured exports where appropriate.

### **12.4 Full backup**

The application should also provide a complete backup option containing:

- Company records.
- Form definitions.
- Form versions.
- Images.
- Attachments.
- Categories.
- Relevant user configuration.
- Database metadata.

A full backup must be distinguishable from an ordinary company export.

### **12.5 Acceptance criteria**

Exported data must preserve all selected company attributes, coordinates, and associated attachments according to the selected export format.

## **Feature 13 – Data import**

### **13.1 Supported formats**

- CSV.
- XLSX.
- JSON.
- GeoJSON.
- KML.
- KMZ.
- ZIP containing supported datasets.

### **13.2 Import process**

1. **Select file**

   User selects a local file.
2. **Analyze file**

   Application detects format, structure, fields, and records.
3. **Map fields**

   User maps source columns to existing or new application fields.
4. **Validate**

   Application checks required values, data types, coordinates, and duplicates.
5. **Preview**

   Display records before importing.
6. **Import**

   Save valid records and attachments.
7. **Report**

   Display imported records, skipped records, and errors.

### **13.3 Field mapping**

This is especially important because your application supports user-defined fields.

For example, an imported Excel file might contain:

| Imported column | Application field   |
| --------------- | ------------------- |
| Business        | Company Name        |
| Tel             | Telephone           |
| GPS Lat         | Latitude            |
| GPS Lon         | Longitude           |
| Sector          | Industry            |
| Employees       | Number of Employees |

If a source field does not exist, the user should be able to create a new field during the import process, provided they have permission.

### **13.4 Duplicate detection**

Duplicate detection should support:

- Internal company ID.
- External identifier.
- Exact name and address.
- Configurable matching rules.
- Optional proximity-based geographical matching.

The application must not automatically merge potentially different companies based solely on similar names.

### **13.5 Import error handling**

The system must provide an error report showing:

- Row number.
- Field name.
- Invalid value.
- Reason for rejection.
- Suggested correction.

The import process should support transactional rollback.

# **4. Multi-user management and synchronization**

Essential architectural component

This is one of the most important parts of the project.

Since multiple users will work with the same company database, the application needs a synchronization mechanism that works reliably even when users are disconnected.

## **Feature 14 – User accounts and permissions**

### **14.1 User management**

The application must support:

- Creating user accounts.
- Editing user profiles.
- Deactivating accounts.
- Password management.
- Login and logout.
- Password recovery when online.
- User activity history.
- Organization membership.

### **14.2 User roles**

Recommended initial roles:

| Role                | Permissions                                  |
| ------------------- | -------------------------------------------- |
| Super administrator | Full system access                           |
| Administrator       | Manage users, forms, companies, and settings |
| Editor              | Create and edit companies                    |
| Contributor         | Create records and edit permitted records    |
| Viewer              | Read-only access                             |

Permissions should also be configurable individually.

For example, an administrator may allow a user to edit company details but prevent them from deleting records or modifying form structures.

### **14.3 Field-level permissions**

The application should support permissions at the field level.

For example:

- All users can view company names.
- Only administrators can edit company identification numbers.
- Only designated users can modify financial information.
- Certain fields may be hidden from specific user groups.

### **14.4 Acceptance criteria**

Users must only be able to perform actions permitted by their roles and assigned permissions.

## **Feature 15 – Offline synchronization**

### **15.1 Description**

Each device must maintain a local copy of the necessary application data.

Users should be able to work without an internet connection and synchronize their changes when connectivity returns.

### **15.2 Synchronization behavior**

When offline:

- New companies are saved locally.
- Edited companies are saved locally.
- Deleted records are marked for synchronization.
- Form changes are queued if the user has permission.
- Images and attachments are stored locally.
- Pending operations are tracked.

When online:

- The application checks server connectivity.
- Pending changes are uploaded.
- Updated server records are downloaded.
- Conflicts are detected.
- Successful synchronization is recorded.

### **15.3 Synchronization status**

Every record should have a synchronization status.

**Synchronization states**

Illustrative examples

Synchronized

Synced

Waiting for upload

Pending

Synchronization running

Syncing

Conflict detected

Conflict

### **15.4 Conflict resolution**

A conflict occurs when two users modify the same record while disconnected.

The application must not silently overwrite information.

Recommended resolution options:

1. Keep the server version.
2. Keep the local version.
3. Review both versions.
4. Manually merge individual field values.

The application should retain a history of conflicting changes.

For different fields modified independently, the system may automatically merge the changes.

For the same field modified by multiple users, manual resolution should be available.

### **15.5 Synchronization architecture**

Use a change-based synchronization mechanism.

Each change should include:

- Record ID.
- Operation ID.
- User ID.
- Device ID.
- Record version.
- Modification timestamp.
- Changed fields.
- Operation type.
- Form version.

Synchronization must be idempotent: repeating an upload must not create duplicate records or apply the same operation twice.

### **15.6 Important consideration: Dynamic forms and synchronization**

Form definitions must also be synchronized.

For example:

- Administrator adds a field.
- The new field definition is uploaded.
- Other devices receive the updated form definition.
- Existing company records remain intact.
- Users can begin entering values into the new field.

The system must handle cases where an offline user is still using an older form version.


### **16.2 Supported map formats**

Recommended initial support:

| Format     | Purpose                            |
| ---------- | ---------------------------------- |
| MBTiles    | Offline raster or vector tiles     |
| GeoPackage | Geographical datasets and tiles    |
| PMTiles    | Portable tiled map datasets        |
| GeoJSON    | Vector geographical features       |
| KML/KMZ    | Geographical features and overlays |
| GeoTIFF    | Raster geographical data           |

The application should distinguish between basemaps and geographical overlays.

For example, a basemap can show streets and terrain, while a separate overlay can show administrative boundaries or user-imported geographical information.

### **16.3 Download workflow**

1. User opens Map Management.
2. User selects Download Map.
3. User selects a geographical area.
4. User chooses available zoom levels.
5. Application calculates the approximate download size.
6. User confirms.
7. Application downloads the map data.
8. Application validates the downloaded dataset.
9. Application stores it locally.
10. The map becomes available offline.

### **16.4 Map management**

Users must be able to:

- Install map datasets.
- Remove map datasets.
- View available map areas.
- View dataset sizes.
- View supported zoom levels.
- Activate or deactivate map layers.
- Select the active basemap.
- Import new map files.


## **6.2 Proposed company database structure**

The `companies` table should contain stable system-level information:

| Column          | Type                   | Purpose                       |
| --------------- | ---------------------- | ----------------------------- |
| id              | UUID                   | Unique company identifier     |
| organization_id | UUID                   | Owning organization           |
| form_version_id | UUID                   | Applicable form version       |
| name            | TEXT                   | Optional indexed display name |
| latitude        | DOUBLE                 | Latitude                      |
| longitude       | DOUBLE                 | Longitude                     |
| location        | GEOGRAPHY(POINT, 4326) | Spatial representation        |
| created_by      | UUID                   | Creator                       |
| created_at      | TIMESTAMP              | Creation date                 |
| updated_at      | TIMESTAMP              | Modification date             |
| deleted_at      | TIMESTAMP              | Soft deletion                 |
| version         | INTEGER                | Record version                |

The name column is a convenient indexed field for basic search. Its value should be derived from a configured primary company-name field rather than treated as a second independent source of truth.

Other company attributes should be stored dynamically.


## **Main application navigation**

**Map**

Interactive geographical view

**Companies**

Company database and management

**Form Builder**

Create and configure dynamic fields

**Map Management**

Import, download, and manage maps

**Import / Export**

Data exchange and backups

**Users & Permissions**

Accounts, roles, and access

**Synchronization**

Offline changes and conflicts

**Settings**

Application preferences

## **7.1 Main map screen**

The main map screen should contain:

- Navigation sidebar.
- Map canvas.
- Search field.
- Company markers.
- Zoom controls.
- Compass.
- Scale indicator.
- Coordinate display.
- Full-screen button.
- Layer selector.
- Selected-company information panel.
- Synchronization indicator.

The user should be able to open and close the side panels without interrupting map navigation.

## **7.2 Company management screen**

The company management page should provide:

- Table/list of companies.
- Add company button.
- Search.
- Filters.
- Sorting.
- Bulk selection.
- Bulk deletion with confirmation.
- Bulk export.
- Company editing.
- Company detail preview.

Users should be able to switch between list view and map view.


### **9.1 Authentication**

- Secure password hashing.
- Secure session management.
- Token expiration and renewal.
- Protection against brute-force login attempts.
- Optional multi-factor authentication.
- Secure logout.

### **9.2 Data protection**

- HTTPS for server communication.
- Encrypted local database where appropriate.
- Encryption of sensitive local attachments.
- Secure backup storage.
- Protection against unauthorized file access.
- Validation of uploaded files.
- Protection against malicious imported files.

### **9.3 Multi-user data isolation**

Each organization must only access its own data unless explicitly authorized.

The backend must enforce access restrictions even if a user attempts to bypass frontend controls.

### **9.4 Audit history**

The application should record:

- Who created a company.
- Who modified it.
- Which fields changed.
- When changes occurred.
- Who deleted or restored records.
- Who modified form definitions.
- Import and export operations.
- Synchronization events.

# **10. Performance and reliability requirements**

The following are proposed initial engineering targets, to be validated against realistic hardware and datasets.

| Requirement          | Target                                                 |
| -------------------- | ------------------------------------------------------ |
| Application startup  | Under 5 seconds on supported hardware                  |
| Local company search | Under 500 ms for typical queries                       |
| Record saving        | Under 1 second for ordinary records                    |
| Map interaction      | Target 60 FPS on supported hardware                    |
| Marker support       | 10,000+ companies with clustering                      |
| Local database       | 100,000+ company records                               |
| Offline operation    | No server connection required for core local functions |
| Data integrity       | No silent data loss                                    |
| Synchronization      | Automatic retry after connectivity returns             |

Large datasets must use marker clustering, viewport-based loading, and efficient spatial indexes.

Image loading must be asynchronous.

The application should avoid loading all company records and original photographs into memory simultaneously.

# **11. Important technical rules**

These rules should be treated as architectural constraints rather than optional implementation details.

1. Company fields must be dynamically configurable.
2. The company form must not be hardcoded.
3. Form definitions must be stored separately from company records.
4. Fields must have stable unique identifiers.
5. Removing a field must not silently destroy existing company information.
6. All company records must have stable UUIDs.
7. Geographical coordinates must be stored independently of map display projection.
8. The local database must work without an internet connection.
9. Offline changes must be queued for synchronization.
10. Synchronization must prevent duplicate operations.
11. Concurrent changes must be detected and resolved safely.
12. Desktop and web clients must share the same business rules.
13. All import and export operations must support dynamic company fields.
14. Map datasets must be independent of company records.
15. All essential company information must remain accessible after application restart.

# **12. Testing and acceptance plan**

The application should be tested in separate functional groups.

| Test group         | Main tests                                     |
| ------------------ | ---------------------------------------------- |
| Form builder       | Add, remove, rename, reorder, configure fields |
| Company management | Create, edit, delete, duplicate                |
| Map                | Display markers, select, navigate              |
| Navigation         | Zoom, pan, rotate, full-screen                 |
| Coordinates        | Precision and coordinate conversion            |
| Import             | All supported formats, field mapping           |
| Export             | All supported formats and attachments          |
| Offline            | Restart, edit, save without internet           |
| Synchronization    | Upload, download, conflict resolution          |
| Multi-user         | Permissions and concurrent editing             |
| Security           | Access control and data isolation              |
| Performance        | Large datasets and image loading               |

## **12.1 Critical end-to-end acceptance scenarios**

**Scenario A – Creating a completely customized company record**

1. Administrator creates a new field called Company Type.
2. Administrator creates another field called Number of Employees.
3. Administrator adds a photograph field.
4. Administrator saves the form.
5. User opens Add Company.
6. The newly configured fields appear automatically.
7. User completes the form and saves.
8. Company appears on the map.

Expected result: No programming or database schema modification is necessary to introduce these fields.

**Scenario B – Removing a field**

1. Administrator removes a field from the form.
2. Application asks whether to archive or permanently delete it.
3. Administrator chooses archive.
4. New company forms no longer display the field.
5. Previously saved values remain accessible in historical records.

Expected result: No accidental loss of existing company information.

**Scenario C – Two users editing offline**

1. User A disconnects from the internet.
2. User B disconnects from the internet.
3. Both edit the same company.
4. Both reconnect.
5. Application detects conflicting modifications.
6. Application provides a comparison and resolution interface.

Expected result: Neither user's changes are silently discarded.

**Scenario D – Full offline operation**

1. User downloads a geographical map.
2. User imports company records.
3. User disconnects from the internet.
4. User creates new companies.
5. User edits existing companies.
6. User restarts the application.
7. User continues working with the same data.

Expected result: All previously saved data and available maps remain accessible.

# **13. Recommended implementation roadmap**

I recommend developing the application in phases instead of trying to implement all features simultaneously.

1. **Phase 1 – Foundation**

   Highest priority
   - Project structure.
   - Desktop and web application shells.
   - Local SQLite database.
   - Central PostgreSQL database.
   - Authentication.
   - Organization management.
   - Initial offline map display.
2. **Phase 2 – Dynamic forms and companies**
   - Form builder.
   - Add and remove fields.
   - Field types and validation.
   - Form versioning.
   - Company registration.
   - Company editing and deletion.
   - Image and attachment management.
3. **Phase 3 – Map functionality**
   - Company markers.
   - Information popups.
   - Details sidebar.
   - Mouse-wheel zoom.
   - Drag-and-drop panning.
   - Zoom controls.
   - Full-screen mode.
   - Coordinates.
   - Rotation.
   - Scale and compass.
4. **Phase 4 – Data exchange**
   - CSV import/export.
   - Excel import/export.
   - JSON import/export.
   - GeoJSON.
   - KML/KMZ.
   - Attachments and backup.
5. **Phase 5 – Multi-user and synchronization**
   - User roles.
   - Permissions.
   - Offline operation queues.
   - Automatic synchronization.
   - Conflict resolution.
   - Audit history.
6. **Phase 6 – Advanced functionality**
   - Marker clustering.
   - Advanced search.
   - Map layers.
   - Distance measurement.
   - Advanced filtering.
   - Performance optimization.
   - Security testing.


# **Software Requirements Specification (SRS)**

## **Offline Company Mapping & Management System**

Architecture finalized

Implementation-ready draft

Version 3.0

**Project type:** Cross-platform GIS and company management system\
**Platforms:** Windows, macOS, Linux, Web\
**Operating mode:** Online and offline\
**User model:** Multiple users, organizations, configurable permissions\
**Map coverage:** Worldwide, with support for selected countries, regions, cities, and custom geographical areas\
**Form architecture:** Advanced, fully dynamic form builder

# **1. Finalized architectural decisions**

The following decisions are now considered the baseline for development.

| Area               | Final decision                                      |
| ------------------ | --------------------------------------------------- |
| Desktop            | Tauri + React + TypeScript                          |
| Web                | React + TypeScript PWA                              |
| Map engine         | MapLibre GL JS                                      |
| Central database   | PostgreSQL + PostGIS                                |
| Local database     | SQLite                                              |
| Backend            | Python + FastAPI                                    |
| Map formats        | MBTiles, GeoPackage, PMTiles, GeoJSON, GeoTIFF      |
| Data exchange      | CSV, XLSX, JSON, GeoJSON, KML, KMZ, ZIP             |
| Authentication     | Central authentication with offline device sessions |
| Synchronization    | Automatic and manual                                |
| Form configuration | Organization-specific                               |
| Form permissions   | Assigned to designated users and roles              |
| Dynamic fields     | Advanced form builder                               |
| Field removal      | Any field type can be removed from the active form  |
| Map coverage       | Worldwide and user-defined areas                    |
| Attachments        | Locally stored and centrally synchronized           |
| Backup             | Local and central backup                            |

## **1.1 Essential design principle**

The application must be driven by configuration rather than hardcoded company fields.

This means:

- Users with appropriate permissions can create fields.
- Users can assign any name to a field.
- Users can select the field type.
- Users can modify field properties.
- Users can remove any field type.
- Users can arrange fields into sections.
- Users can create conditional fields.
- Users can create repeating sections.
- Users can configure formulas.
- Users can define relationships between company records.

The company registration form must automatically reflect the current organization-specific form configuration.

**No programming, SQL schema changes, or application redeployment should be necessary when an authorized user adds or removes a field.**

## **1.2 Who can modify the forms?**

Your requirement is interpreted as permission-based authorization.

You designate users who are allowed to manage the form structure.

For example:

| User                       | Form permissions                        |
| -------------------------- | --------------------------------------- |
| System administrator       | Full access                             |
| Organization administrator | Full access within organization         |
| Designated form manager    | Create, edit, remove and publish fields |
| Company editor             | Complete and edit company forms         |
| Viewer                     | View company information only           |

Permissions must be configurable.

A user should not need to be a system administrator to manage forms if you have explicitly granted that user the necessary permissions.

# **2. Final system architecture**

The system will consist of three main applications connected through a common backend.

## **System architecture**

**Desktop client**

Tauri, React, SQLite, local map files

**Web client**

PWA, React, IndexedDB, cached map files

HTTPS / synchronization API

**Central application backend**

FastAPI · Authentication · Permissions · Forms · Companies · Synchronization · Import/export

**PostgreSQL + PostGIS**

Companies, forms, geographical data, users, audit history

**File storage**

Images, documents, map datasets, backups

## **2.1 Desktop application**

The desktop application must:

- Install as a native application.
- Work without internet after initial setup.
- Store company data locally in SQLite.
- Store map datasets locally.
- Store images and documents locally.
- Synchronize with the central server.
- Support automatic and manual synchronization.
- Provide access to local files and directories through controlled native APIs.

## **2.2 Web application**

The web application must:

- Run in supported modern browsers.
- Support installation as a PWA.
- Cache the application interface.
- Store offline company records in IndexedDB.
- Use locally available map datasets.
- Maintain an offline operation queue.
- Synchronize when connectivity returns.

For larger web map datasets, use persistent browser storage and verify available storage quotas. Browser storage is not guaranteed to be permanent, so users must be warned if storage is insufficient.

## **2.3 Shared business logic**

The desktop and web clients must use the same:

- Field definitions.
- Form validation rules.
- Company data models.
- Permissions.
- Import/export specifications.
- Synchronization protocols.

The backend must remain the authority for central data and permissions.

Client-side permissions are for usability, not security enforcement.

# **3. Application settings menu**

New mandatory module

The settings menu must be a central management area where authorized users can add, remove, and modify configurable elements.

[Customizable Menu](https://images.openai.com/static-rsc-4/b324jafpCysVwEWxhR4FLueAdAaXqKkpP04Q3LA4rEaCmlG4QH1hvM6mV9cG2M1WFwghX4TmYaq9Ab-KlGZoENoqWXeNLHXnIEJ3OXVnjugAxIMYDVyXtOeh8X63SAwqkJVl-hn-VgQkIHLZ02nEPGcV2TOcxQD4IJdCKIXpjHU?purpose=inline)

[mobohubb.readme.io](https://mobohubb.readme.io/docs/customizable-menu?utm_source=chatgpt.com)

## **3.1 Settings menu structure**

The settings menu should contain the following sections:

| Section              | Functions                                         |
| -------------------- | ------------------------------------------------- |
| Organization         | Name, details, organization settings              |
| Users                | Add, edit, deactivate, remove users               |
| Roles & Permissions  | Assign and configure permissions                  |
| Company Forms        | Create and manage registration forms              |
| Form Fields          | Add, rename, modify, archive, remove fields       |
| Form Sections        | Add, rename, reorder and remove sections          |
| Field Options        | Manage dropdown and multiple-selection values     |
| Categories           | Manage company categories                         |
| Marker Styles        | Configure marker icons and colors                 |
| Map Settings         | Map sources, projections and default views        |
| Map Datasets         | Download, import, activate and remove maps        |
| Import/Export        | Configure supported formats and defaults          |
| Synchronization      | Automatic sync, manual sync and conflict settings |
| Storage              | Attachments, cache, database and backups          |
| Audit History        | Review changes and administrative actions         |
| Application Settings | Language, display, coordinates and preferences    |

## **3.2 Settings permissions**

Each section must have independent permissions.

For example, a user could have permission to manage form fields but not manage user accounts.

Required permission identifiers:

```
settings.view

settings.organization.manage
settings.users.manage
settings.roles.manage

forms.view
forms.create
forms.edit
forms.publish
forms.delete

fields.create
fields.edit
fields.remove
fields.archive

maps.manage
maps.import
maps.download
maps.delete

data.import
data.export

sync.manage
backup.create
backup.restore

audit.view
```

Permissions should be scoped to an organization.

The application must allow an administrator to designate individual users or groups to receive these permissions.

## **3.3 Settings interface behavior**

Every settings section must provide appropriate operations:

- Add.
- View.
- Edit.
- Save.
- Cancel.
- Remove.
- Restore, where applicable.

Destructive operations must require confirmation.

Changes should be saved transactionally and recorded in the audit history.

For form changes, provide a draft and published state so users can review changes before making them available to other users.

# **4. Advanced dynamic form builder – implementation specification**

This is the most important application module.

## **4.1 Form management**

Each organization must be able to have one or more company forms.

The form manager must support:

- Creating a form.
- Naming a form.
- Editing a form.
- Duplicating a form.
- Publishing a form.
- Creating new form versions.
- Archiving forms.
- Removing forms.
- Assigning form permissions.

Each form must have a unique identifier.

## **4.2 Field creation**

An authorized user must be able to select Add Field.

The application must open a field configuration window.

[Field Types](https://images.openai.com/static-rsc-4/RdierTpKVwdww9-z1nfTK4kKva7pYUyuzgZIFYjOM-qT6LxQL10qH1g-wql5seHcQhfzOw78Asmr-tqdsK4Tz_QMW-JHYms9JeSn1VT4YJjJ20g3AxNWbv5mej7MSEAroZrUtprocmbckWJmqclThOfCvpT58NgOUZrJgO1CYL0?purpose=inline)

[docs.knack.com](https://docs.knack.com/v3/docs/field-types?utm_source=chatgpt.com)

The configuration window must contain:

| Property          | Description                              |
| ----------------- | ---------------------------------------- |
| Field name        | Internal identifier                      |
| Field label       | Name displayed to users                  |
| Field type        | Type of input                            |
| Description       | Explanation of field                     |
| Placeholder       | Example input text                       |
| Default value     | Predefined value                         |
| Required          | Mandatory or optional                    |
| Visible           | Display or hide field                    |
| Editable          | Allow modification                       |
| Searchable        | Include in search                        |
| Filterable        | Include in filters                       |
| Unique            | Require unique value where applicable    |
| Display order     | Position in form                         |
| Section           | Assigned form section                    |
| Validation        | Input validation rules                   |
| Conditional logic | Rules controlling visibility or behavior |

### **Important distinction**

The internal field name and display label must be separate.

Example:

- Internal name: `company_registration_number`
- Display label: `Company Registration Number`

Changing the display label must not break existing stored data.

Internal names must be unique within a form. If a name is changed, the stable field UUID must remain unchanged.

## **4.3 Field removal**

Any input field, regardless of its type, must be removable.

This includes:

- Text fields.
- Number fields.
- Date fields.
- Dropdowns.
- Checkboxes.
- Formula fields.
- Relationship fields.
- Image fields.
- Attachment fields.
- Geographic fields.
- Repeating sections and their child fields.

Removal must be available from both the form builder and the field settings menu.

Recommended removal behavior:

1. User selects Remove Field.
2. Application checks whether the field contains existing data.
3. Application checks whether other fields depend on it.
4. Application displays the consequences.
5. User chooses Archive or Permanently Delete.
6. Application confirms the operation.
7. The form definition is updated.
8. Existing records are handled according to the selected policy.
9. The action is written to audit history.

**Default behavior:** Archive the field, removing it from the active registration form while preserving its historical data.

Permanent deletion must be a separate, explicitly authorized operation.

If another field's formula or conditional logic depends on the field being removed, the application must require those dependencies to be resolved first.

## **4.4 Advanced field types**

The implementation must support these initial field types:

| Type              | Configuration                        |
| ----------------- | ------------------------------------ |
| Text              | Length, pattern, default             |
| Long text         | Maximum length                       |
| Integer           | Minimum, maximum                     |
| Decimal           | Precision, range                     |
| Currency          | Currency code, precision             |
| Date              | Minimum and maximum dates            |
| Time              | Time format                          |
| Date-time         | Timezone behavior                    |
| Boolean           | Default checked state                |
| Single choice     | Configurable options                 |
| Multiple choice   | Configurable options                 |
| Email             | Email validation                     |
| Phone             | Format and country code              |
| URL               | URL validation                       |
| Address           | Address components                   |
| Coordinates       | Latitude and longitude               |
| Image             | File types, size, multiple images    |
| Attachment        | Allowed file types and size          |
| Rating            | Minimum, maximum and increments      |
| Formula           | Expression and output type           |
| Relationship      | Related entity and selection rules   |
| Repeating section | Multiple instances of grouped fields |

Future field types must be implementable as independent components without changing existing records.

## **4.5 Conditional logic**

Users must be able to configure rules such as:

```
IF Company Type = Manufacturer
THEN Show Production Capacity

IF Has Multiple Locations = Yes
THEN Show Branches Section

IF Number of Employees > 100
THEN Show Large Company Classification
```

Supported operators:

- Equals.
- Does not equal.
- Greater than.
- Less than.
- Contains.
- Is empty.
- Is not empty.
- AND.
- OR.
- NOT.

The application must prevent circular dependencies and invalid expressions.

Conditional rules must be evaluated locally, without requiring a server connection.

## **4.6 Repeating sections**

A repeating section allows multiple instances of the same group of fields.

Example: Company contacts.

| Contact name | Phone  | Email              | Position |
| ------------ | ------ | ------------------ | -------- |
| John         | 123456 | john\@example.com  | Director |
| Maria        | 456789 | maria\@example.com | Manager  |

Users must be able to add and remove rows.

The same functionality should support:

- Company branches.
- Departments.
- Contacts.
- Facilities.
- Products.
- Certifications.

## **4.7 Formula fields**

The form builder should support calculated values.

Example:

```
Annual Revenue = Monthly Revenue × 12

Total Employees = Full-Time + Part-Time

Company Age = Current Year - Establishment Year
```

Formula execution must use a restricted expression engine, not arbitrary JavaScript or Python execution.

The formula engine must support validation, type checking, dependency tracking, and safe evaluation.

## **4.8 Form publishing**

Form modifications must initially be saved as drafts.

The user must be able to preview the form before publishing it.

Publishing must:

- Create a new immutable form version.
- Make the version available to authorized users.
- Queue synchronization.
- Preserve historical versions.
- Record who published the form.

Existing company records must retain their original form version reference.

# **5. Data model and database specification**

The system must use two complementary database structures:

- PostgreSQL + PostGIS as the central source of truth.
- SQLite as the local desktop database.
- IndexedDB as the browser's local persistence layer.

The desktop and web clients must use logically equivalent data models.

## **5.1 Database entity relationships**

\#chatgpt-mermaid-\_r_1df\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,Segoe UI,Helvetica,Apple Color Emoji,Arial,sans-serif,Segoe UI Emoji,Segoe UI Symbol;font-size:16px;fill:rgb(13, 13, 13);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_1df\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_1df\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_1df\_ .error-icon{fill:rgb(243, 243, 243);}#chatgpt-mermaid-\_r_1df\_ .error-text{fill:rgb(13, 13, 13);stroke:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_1df\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_1df\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_1df\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_1df\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_1df\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_1df\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_1df\_ .marker{fill:rgb(143, 143, 143);stroke:rgb(143, 143, 143);}#chatgpt-mermaid-\_r_1df\_ .marker.cross{stroke:rgb(143, 143, 143);}#chatgpt-mermaid-\_r_1df\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,Segoe UI,Helvetica,Apple Color Emoji,Arial,sans-serif,Segoe UI Emoji,Segoe UI Symbol;font-size:16px;}#chatgpt-mermaid-\_r_1df\_ p{margin:0;}#chatgpt-mermaid-\_r_1df\_ .entityBox{fill:rgb(222, 234, 251);stroke:rgb(83, 154, 248);}#chatgpt-mermaid-\_r_1df\_ .relationshipLabelBox{fill:rgb(243, 243, 243);opacity:0.7;background-color:rgb(243, 243, 243);}#chatgpt-mermaid-\_r_1df\_ .relationshipLabelBox rect{opacity:0.5;}#chatgpt-mermaid-\_r_1df\_ .labelBkg{background-color:rgba(243, 243, 243, 0.5);}#chatgpt-mermaid-\_r_1df\_ .edgeLabel{background-color:rgb(252, 252, 252);}#chatgpt-mermaid-\_r_1df\_ .edgeLabel .label rect{fill:rgb(252, 252, 252);}#chatgpt-mermaid-\_r_1df\_ .edgeLabel .label text{fill:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_1df\_ .edgeLabel .label{fill:rgb(83, 154, 248);font-size:14px;}#chatgpt-mermaid-\_r_1df\_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,Segoe UI,Helvetica,Apple Color Emoji,Arial,sans-serif,Segoe UI Emoji,Segoe UI Symbol;color:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_1df\_ .edge-pattern-dashed{stroke-dasharray:8,8;}#chatgpt-mermaid-\_r_1df\_ .node rect,#chatgpt-mermaid-\_r_1df\_ .node circle,#chatgpt-mermaid-\_r_1df\_ .node ellipse,#chatgpt-mermaid-\_r_1df\_ .node polygon{fill:rgb(222, 234, 251);stroke:rgb(83, 154, 248);stroke-width:1px;}#chatgpt-mermaid-\_r_1df\_ .relationshipLine{stroke:rgb(143, 143, 143);stroke-width:1px;fill:none;}#chatgpt-mermaid-\_r_1df\_ .marker{fill:none!important;stroke:rgb(143, 143, 143)!important;stroke-width:1;}#chatgpt-mermaid-\_r_1df\_ [data-look=neo].labelBkg{background-color:rgba(243, 243, 243, 0.5);}#chatgpt-mermaid-\_r_1df\_ .node .neo-node{stroke:rgb(83, 154, 248);}#chatgpt-mermaid-\_r_1df\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_1df\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_1df\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_1df\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_1df\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_1df\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_1df\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_1df\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_1df\_ [data-look="neo"].node .neo-line path{stroke:rgb(83, 154, 248);filter:none;}#chatgpt-mermaid-\_r_1df\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_1df\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_1df\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_1df\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_1df\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_1df\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_1df\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_1df\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,Segoe UI,Helvetica,Apple Color Emoji,Arial,sans-serif,Segoe UI Emoji,Segoe UI Symbol;}ORGANIZATIONSORGANIZATION_MEMBERSUSERSFORMSFORM_VERSIONSFORM_SECTIONSFORM_FIELDSFIELD_OPTIONSCOMPANIESCOMPANY_FIELD_VALUESATTACHMENTSROLESROLE_PERMISSIONSUSER_ROLESMAP_DATASETSDEVICESSYNC_OPERATIONSAUDIT_LOGScontainsjoinsownsversionscontainscontainsoffersownsstructuresstoresdefinescontainsdefinesgrantsreceivesownsregisterscreatesrecords

## **5.2 Core tables**

The following table definitions constitute the required logical schema.

### **A. Organization and user tables**

| Table                     | Important columns                            |
| ------------------------- | -------------------------------------------- |
| organizations             | id, name, slug, settings, created_at         |
| users                     | id, email, password_hash, status, created_at |
| organization_members      | id, organization_id, user_id, status         |
| roles                     | id, organization_id, name, description       |
| permissions               | id, code, description                        |
| role_permissions          | role_id, permission_id                       |
| user_roles                | user_id, role_id, organization_id            |
| user_permission_overrides | user_id, permission_id, allowed              |

An organization may have multiple users and multiple roles.

Individual permission overrides must be supported, with explicit rules for resolving role and user-level permissions.

### **B. Form tables**

| Table              | Important columns                                                    |
| ------------------ | -------------------------------------------------------------------- |
| forms              | id, organization_id, name, status                                    |
| form_versions      | id, form_id, version_number, schema_json, published_at               |
| form_sections      | id, form_version_id, name, position                                  |
| form_fields        | id, form_version_id, section_id, field_key, label, type, config_json |
| field_options      | id, field_id, value, label, position                                 |
| field_rules        | id, form_version_id, rule_type, expression_json                      |
| field_dependencies | id, source_field_id, dependent_field_id, dependency_type             |

### **C. Company tables**

| Table                    | Important columns                                             |
| ------------------------ | ------------------------------------------------------------- |
| companies                | id, organization_id, form_version_id, name, location, version |
| company_field_values     | id, company_id, field_id, value_json                          |
| company_repeating_values | id, company_id, section_id, row_id, values_json               |
| attachments              | id, company_id, filename, mime_type, storage_path, checksum   |
| company_categories       | id, organization_id, name, style_config                       |

### **D. Map tables**

| Table                | Important columns                                         |
| -------------------- | --------------------------------------------------------- |
| map_datasets         | id, organization_id, name, format, coverage, storage_path |
| map_layers           | id, dataset_id, name, layer_type, style_json              |
| user_map_preferences | id, user_id, organization_id, settings_json               |

### **E. Synchronization and audit tables**

| Table            | Important columns                                                        |
| ---------------- | ------------------------------------------------------------------------ |
| devices          | id, user_id, device_name, last_sync_at                                   |
| sync_operations  | id, device_id, operation_id, entity_type, entity_id, payload             |
| sync_checkpoints | id, device_id, organization_id, cursor                                   |
| record_versions  | id, entity_type, entity_id, version, snapshot                            |
| conflict_records | id, entity_type, entity_id, local_version, server_version, status        |
| audit_logs       | id, organization_id, user_id, action, entity_type, entity_id, created_at |

## **5.3 Dynamic field storage**

Use a hybrid data model.

Stable system-level attributes such as IDs, organization ownership, timestamps, and geographical coordinates should have dedicated database columns.

Custom company attributes should be stored as typed JSON-compatible values associated with stable field IDs.

Example:

```
{
  "company_id": "9e9d2e18-0000-4000-8000-000000000001",
  "form_version_id": "5a3e2d11-0000-4000-8000-000000000001",
  "values": {
    "field-001": "Example Ltd",
    "field-002": "Manufacturing",
    "field-003": 125,
    "field-004": true,
    "field-005": 450000.50,
    "field-006": {
      "latitude": 42.6977,
      "longitude": 23.3219
    }
  }
}
```

Important implementation rules:

- Use UUIDs for stable field identities.
- Never use display labels as database identifiers.
- Validate values against the field type.
- Store dates and timestamps in normalized formats.
- Store monetary amounts using decimal-safe representations.
- Store files separately from the database and reference them by attachment IDs.
- Do not store large images as ordinary JSON values.
- Store coordinates in WGS84 and index spatial locations using PostGIS.

## **5.4 Form version compatibility**

A company record must reference the form version used to create it.

When a form is modified:

- Old records remain associated with their original version.
- New records use the latest published version.
- Existing records can be migrated to newer versions through an explicit migration process.
- Archived fields remain available in historical records.
- Required fields introduced later must not invalidate historical records automatically.

The application must include a version migration preview showing affected records and values before any bulk migration.

# **6. Database migration plan**

Database migrations must be version-controlled and executed through an automated migration framework.

Recommended backend tooling: Alembic for PostgreSQL, with a corresponding SQLite migration strategy.

## **6.1 Migration sequence**

| Migration | Description                                      |
| --------- | ------------------------------------------------ |
| 001       | Create organizations and users                   |
| 002       | Create roles and permissions                     |
| 003       | Create organization membership                   |
| 004       | Create forms and form versions                   |
| 005       | Create form sections and fields                  |
| 006       | Create field options and conditional rules       |
| 007       | Create companies and dynamic values              |
| 008       | Create repeating section storage                 |
| 009       | Create attachments and file metadata             |
| 010       | Enable PostGIS and create spatial indexes        |
| 011       | Create map datasets and map layers               |
| 012       | Create devices and synchronization tables        |
| 013       | Create record versions and conflict management   |
| 014       | Create audit history                             |
| 015       | Create full-text and custom-field search indexes |

## **6.2 Example migration: dynamic fields**

```

CREATE TABLE form_fields (
    id UUID PRIMARY KEY,
    form_version_id UUID NOT NULL
        REFERENCES form_versions(id),
    section_id UUID,
    field_key VARCHAR(150) NOT NULL,
    label VARCHAR(255) NOT NULL,
    field_type VARCHAR(50) NOT NULL,
    config_json JSONB NOT NULL DEFAULT '{}',
    position INTEGER NOT NULL DEFAULT 0,
    is_required BOOLEAN NOT NULL DEFAULT FALSE,
    is_archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (form_version_id, field_key)
);

CREATE INDEX idx_form_fields_version
    ON form_fields(form_version_id);

CREATE TABLE company_field_values (
    id UUID PRIMARY KEY,
    company_id UUID NOT NULL REFERENCES companies(id),
    field_id UUID NOT NULL REFERENCES form_fields(id),
    value_json JSONB,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (company_id, field_id)
);

CREATE INDEX idx_company_field_values_field
    ON company_field_values(field_id);

```

This is an illustrative schema migration. Production migrations must also implement organization-level ownership constraints, archived-field retention, indexes, and transactional safeguards.

## **6.3 Migration requirements**

Every migration must:

1. Have a unique version.
2. Be reversible where practical.
3. Validate existing data before structural changes.
4. Avoid destructive changes without an explicit data migration.
5. Support transactional execution.
6. Be tested against PostgreSQL and supported SQLite versions.
7. Have a documented rollback or recovery procedure.

Use expand-and-contract migrations for schema changes that affect multiple concurrently running clients.

Older desktop and web clients must receive a compatible update path rather than suddenly becoming unable to read synchronized records.

# **7. API contracts**

The backend must expose a versioned REST API.

Base path:

`/api/v1`

All requests must be authenticated except explicitly public authentication endpoints.

All organization-scoped endpoints must verify organization membership and permissions.

## **7.1 Organization and user APIs**

| Method | Endpoint                      | Purpose                       |
| ------ | ----------------------------- | ----------------------------- |
| POST   | `/auth/login`                 | Authenticate user             |
| POST   | `/auth/refresh`               | Refresh session               |
| POST   | `/auth/logout`                | End session                   |
| GET    | `/organizations`              | List accessible organizations |
| GET    | `/organizations/{id}`         | Get organization              |
| POST   | `/organizations`              | Create organization           |
| PATCH  | `/organizations/{id}`         | Modify organization           |
| GET    | `/organizations/{id}/members` | List members                  |
| POST   | `/organizations/{id}/members` | Invite/add member             |
| PATCH  | `/members/{id}`               | Change membership             |
| DELETE | `/members/{id}`               | Remove membership             |

## **7.2 Form APIs**

| Method | Endpoint                    | Purpose                                              |
| ------ | --------------------------- | ---------------------------------------------------- |
| GET    | `/organizations/{id}/forms` | List forms                                           |
| POST   | `/organizations/{id}/forms` | Create form                                          |
| GET    | `/forms/{id}`               | Get form                                             |
| PATCH  | `/forms/{id}`               | Modify draft                                         |
| POST   | `/forms/{id}/versions`      | Create draft version                                 |
| POST   | `/forms/{id}/publish`       | Publish version                                      |
| POST   | `/forms/{id}/archive`       | Archive form                                         |
| DELETE | `/forms/{id}`               | Remove form                                          |
| GET    | `/forms/{id}/fields`        | List fields                                          |
| POST   | `/forms/{id}/fields`        | Add field                                            |
| PATCH  | `/fields/{id}`              | Modify field                                         |
| POST   | `/fields/{id}/archive`      | Remove field from active form                        |
| DELETE | `/fields/{id}`              | Permanently remove field, subject to retention rules |
| POST   | `/forms/{id}/validate`      | Validate form configuration                          |
| GET    | `/forms/{id}/preview`       | Retrieve rendered preview schema                     |

### **Example: Create a new field**

Request:

```
POST /api/v1/forms/{form_id}/fields
Content-Type: application/json
```

```
{
  "field_key": "annual_revenue",
  "label": "Annual Revenue",
  "type": "currency",
  "section_id": "section-uuid",
  "required": false,
  "position": 5,
  "config": {
    "currency": "EUR",
    "precision": 2,
    "minimum": 0
  }
}
```

Expected response:

```
{
  "id": "field-uuid",
  "field_key": "annual_revenue",
  "label": "Annual Revenue",
  "type": "currency",
  "status": "draft"
}
```

### **Example: Remove a field**

Request:

```
POST /api/v1/fields/{field_id}/archive
Content-Type: application/json
```

```
{
  "reason": "No longer required",
  "preserve_historical_values": true
}
```

Expected response:

```
{
  "id": "field-uuid",
  "status": "archived",
  "historical_values_preserved": true
}
```

The API must reject permanent deletion if the field has unresolved dependencies or retention restrictions.

## **7.3 Company APIs**

| Method | Endpoint                    | Purpose             |
| ------ | --------------------------- | ------------------- |
| GET    | `/companies`                | List companies      |
| POST   | `/companies`                | Create company      |
| GET    | `/companies/{id}`           | Retrieve company    |
| PATCH  | `/companies/{id}`           | Modify company      |
| DELETE | `/companies/{id}`           | Soft-delete company |
| POST   | `/companies/{id}/restore`   | Restore company     |
| POST   | `/companies/{id}/duplicate` | Duplicate company   |
| GET    | `/companies/search`         | Search companies    |
| GET    | `/companies/nearby`         | Geographical search |
| POST   | `/companies/bulk`           | Bulk operations     |

### **Example: Create company**

```
{
  "form_version_id": "form-version-uuid",
  "values": {
    "field-001": "Example Company Ltd",
    "field-002": "Manufacturing",
    "field-003": 125
  },
  "location": {
    "latitude": 42.6977,
    "longitude": 23.3219
  }
}
```

The server must validate the form version, field IDs, permissions, values, and geographical coordinates before saving.

## **7.4 Settings APIs**

| Method | Endpoint                       | Purpose                     |
| ------ | ------------------------------ | --------------------------- |
| GET    | `/organizations/{id}/settings` | Retrieve settings           |
| PATCH  | `/organizations/{id}/settings` | Update settings             |
| GET    | `/permissions`                 | List available permissions  |
| GET    | `/roles`                       | List roles                  |
| POST   | `/roles`                       | Create role                 |
| PATCH  | `/roles/{id}`                  | Modify role                 |
| PUT    | `/roles/{id}/permissions`      | Assign permissions          |
| PUT    | `/users/{id}/permissions`      | Assign individual overrides |

## **7.5 Import/export APIs**

| Method | Endpoint                     | Purpose               |
| ------ | ---------------------------- | --------------------- |
| POST   | `/import/analyze`            | Analyze uploaded file |
| POST   | `/import/preview`            | Validate and preview  |
| POST   | `/import/execute`            | Execute import        |
| GET    | `/import/jobs/{id}`          | Import status         |
| POST   | `/export/jobs`               | Create export         |
| GET    | `/export/jobs/{id}`          | Export status         |
| GET    | `/export/jobs/{id}/download` | Download result       |

Large import and export jobs should run asynchronously.

## **7.6 Synchronization APIs**

| Method | Endpoint                       | Purpose                         |
| ------ | ------------------------------ | ------------------------------- |
| POST   | `/sync/push`                   | Upload local operations         |
| GET    | `/sync/pull`                   | Download server changes         |
| POST   | `/sync/ack`                    | Confirm applied operations      |
| GET    | `/sync/status`                 | Retrieve synchronization status |
| GET    | `/sync/conflicts`              | List conflicts                  |
| POST   | `/sync/conflicts/{id}/resolve` | Resolve conflict                |

Use cursor-based synchronization rather than downloading the complete database after every connection.

# **8. Offline synchronization specification**

## **8.1 Local change tracking**

Every local operation must be recorded in a durable operation queue.

Example:

```
{
  "operation_id": "operation-uuid",
  "entity_type": "company",
  "entity_id": "company-uuid",
  "operation": "update",
  "device_id": "device-uuid",
  "base_version": 4,
  "local_version": 5,
  "changed_fields": {
    "field-003": 150
  },
  "created_at": "2026-11-20T13:00:00Z"
}
```

The local queue must survive:

- Application restart.
- Computer restart.
- Temporary connection loss.
- Interrupted synchronization.

## **8.2 Synchronization workflow**

\#chatgpt-mermaid-\_r_1f6\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,Segoe UI,Helvetica,Apple Color Emoji,Arial,sans-serif,Segoe UI Emoji,Segoe UI Symbol;font-size:16px;fill:rgb(13, 13, 13);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_1f6\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_1f6\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_1f6\_ .error-icon{fill:rgb(243, 243, 243);}#chatgpt-mermaid-\_r_1f6\_ .error-text{fill:rgb(13, 13, 13);stroke:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_1f6\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_1f6\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_1f6\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_1f6\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_1f6\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_1f6\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_1f6\_ .marker{fill:rgb(143, 143, 143);stroke:rgb(143, 143, 143);}#chatgpt-mermaid-\_r_1f6\_ .marker.cross{stroke:rgb(143, 143, 143);}#chatgpt-mermaid-\_r_1f6\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,Segoe UI,Helvetica,Apple Color Emoji,Arial,sans-serif,Segoe UI Emoji,Segoe UI Symbol;font-size:16px;}#chatgpt-mermaid-\_r_1f6\_ p{margin:0;}#chatgpt-mermaid-\_r_1f6\_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,Segoe UI,Helvetica,Apple Color Emoji,Arial,sans-serif,Segoe UI Emoji,Segoe UI Symbol;color:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_1f6\_ .cluster-label text{fill:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_1f6\_ .cluster-label span{color:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_1f6\_ .cluster-label span p{background-color:transparent;}#chatgpt-mermaid-\_r_1f6\_ .label text,#chatgpt-mermaid-\_r_1f6\_ span{fill:rgb(13, 13, 13);color:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_1f6\_ .node rect,#chatgpt-mermaid-\_r_1f6\_ .node circle,#chatgpt-mermaid-\_r_1f6\_ .node ellipse,#chatgpt-mermaid-\_r_1f6\_ .node polygon,#chatgpt-mermaid-\_r_1f6\_ .node path{fill:rgb(222, 234, 251);stroke:rgb(83, 154, 248);stroke-width:1px;}#chatgpt-mermaid-\_r_1f6\_ .rough-node .label text,#chatgpt-mermaid-\_r_1f6\_ .node .label text,#chatgpt-mermaid-\_r_1f6\_ .image-shape .label,#chatgpt-mermaid-\_r_1f6\_ .icon-shape .label{text-anchor:middle;}#chatgpt-mermaid-\_r_1f6\_ .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#chatgpt-mermaid-\_r_1f6\_ .rough-node .label,#chatgpt-mermaid-\_r_1f6\_ .node .label,#chatgpt-mermaid-\_r_1f6\_ .image-shape .label,#chatgpt-mermaid-\_r_1f6\_ .icon-shape .label{text-align:center;}#chatgpt-mermaid-\_r_1f6\_ .node.clickable{cursor:pointer;}#chatgpt-mermaid-\_r_1f6\_ .root .anchor path{fill:rgb(143, 143, 143)!important;stroke-width:0;stroke:rgb(143, 143, 143);}#chatgpt-mermaid-\_r_1f6\_ .arrowheadPath{fill:rgb(143, 143, 143);}#chatgpt-mermaid-\_r_1f6\_ .edgePath .path{stroke:rgb(143, 143, 143);stroke-width:1px;}#chatgpt-mermaid-\_r_1f6\_ .flowchart-link{stroke:rgb(143, 143, 143);fill:none;}#chatgpt-mermaid-\_r_1f6\_ .edgeLabel{background-color:rgb(252, 252, 252);text-align:center;}#chatgpt-mermaid-\_r_1f6\_ .edgeLabel p{background-color:rgb(252, 252, 252);}#chatgpt-mermaid-\_r_1f6\_ .edgeLabel rect{opacity:0.5;background-color:rgb(252, 252, 252);fill:rgb(252, 252, 252);}#chatgpt-mermaid-\_r_1f6\_ .labelBkg{background-color:rgba(252, 252, 252, 0.5);}#chatgpt-mermaid-\_r_1f6\_ .cluster rect{fill:rgb(243, 243, 243);stroke:rgba(0, 0, 0, 0.1);stroke-width:1px;}#chatgpt-mermaid-\_r_1f6\_ .cluster text{fill:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_1f6\_ .cluster span{color:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_1f6\_ div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,Segoe UI,Helvetica,Apple Color Emoji,Arial,sans-serif,Segoe UI Emoji,Segoe UI Symbol;font-size:12px;background:rgb(243, 243, 243);border:1px solid rgba(0, 0, 0, 0.1);border-radius:2px;pointer-events:none;z-index:100;}#chatgpt-mermaid-\_r_1f6\_ .flowchartTitleText{text-anchor:middle;font-size:18px;fill:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_1f6\_ rect.text{fill:none;stroke-width:0;}#chatgpt-mermaid-\_r_1f6\_ .icon-shape,#chatgpt-mermaid-\_r_1f6\_ .image-shape{background-color:rgb(252, 252, 252);text-align:center;}#chatgpt-mermaid-\_r_1f6\_ .icon-shape p,#chatgpt-mermaid-\_r_1f6\_ .image-shape p{background-color:rgb(252, 252, 252);padding:2px;}#chatgpt-mermaid-\_r_1f6\_ .icon-shape .label rect,#chatgpt-mermaid-\_r_1f6\_ .image-shape .label rect{opacity:0.5;background-color:rgb(252, 252, 252);fill:rgb(252, 252, 252);}#chatgpt-mermaid-\_r_1f6\_ .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#chatgpt-mermaid-\_r_1f6\_ .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#chatgpt-mermaid-\_r_1f6\_ .node .neo-node{stroke:rgb(83, 154, 248);}#chatgpt-mermaid-\_r_1f6\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_1f6\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_1f6\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_1f6\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_1f6\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_1f6\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_1f6\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_1f6\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_1f6\_ [data-look="neo"].node .neo-line path{stroke:rgb(83, 154, 248);filter:none;}#chatgpt-mermaid-\_r_1f6\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_1f6\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_1f6\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_1f6\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_1f6\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_1f6\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_1f6\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_1f6\_ .node text{font-size:14px;font-weight:600;letter-spacing:normal;fill:rgb(0, 79, 153);}#chatgpt-mermaid-\_r_1f6\_ .edgeLabels text{font-size:13px;font-weight:600;letter-spacing:-0.08px;fill:rgb(0, 79, 153);}#chatgpt-mermaid-\_r_1f6\_ .node tspan[font-weight="normal"],#chatgpt-mermaid-\_r_1f6\_ .edgeLabels tspan[font-weight="normal"]{font-weight:600;}#chatgpt-mermaid-\_r_1f6\_ .edgeLabel .label rect{opacity:1;rx:13px;ry:13px;fill:rgb(245, 250, 255);stroke:rgb(206, 219, 229);stroke-width:1px;}#chatgpt-mermaid-\_r_1f6\_ .node rect,#chatgpt-mermaid-\_r_1f6\_ .node circle,#chatgpt-mermaid-\_r_1f6\_ .node ellipse,#chatgpt-mermaid-\_r_1f6\_ .node polygon,#chatgpt-mermaid-\_r_1f6\_ .node path{fill:rgb(229, 243, 255);stroke:rgba(0, 0, 0, 0.1);stroke-width:1px;}#chatgpt-mermaid-\_r_1f6\_ .node rect{rx:16px;ry:16px;}#chatgpt-mermaid-\_r_1f6\_ .mermaid-decision .label-container{fill:rgb(245, 250, 255);stroke:rgb(206, 219, 229);stroke-dasharray:2px,2px;}#chatgpt-mermaid-\_r_1f6\_ .edgePaths .flowchart-link{stroke:rgb(143, 143, 143);stroke-width:1px;stroke-linecap:round;stroke-linejoin:round;}#chatgpt-mermaid-\_r_1f6\_ .marker{fill:rgb(143, 143, 143);stroke:rgb(143, 143, 143);}#chatgpt-mermaid-\_r_1f6\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,Segoe UI,Helvetica,Apple Color Emoji,Arial,sans-serif,Segoe UI Emoji,Segoe UI Symbol;}User changes dataSave to local databaseAdd operation to sync queueInternet available?Keep operation pendingUpload pending operationsServer accepts changes?Create conflict or errorRecord serveracknowledgementPresent resolution optionsDownload server changesUpdate local databaseUpdate sync checkpointDisplay synchronized statusNoYesNoYes

## **8.3 Automatic synchronization**

Users must be able to enable or disable automatic synchronization.

When enabled, synchronization should occur:

- When internet connectivity returns.
- At configurable intervals.
- When the application starts.
- After significant local operations, subject to batching and network limits.

## **8.4 Manual synchronization**

Provide a Sync Now button.

The button should display:

- Pending uploads.
- Pending downloads.
- Number of conflicts.
- Last successful synchronization.
- Current synchronization status.

Manual synchronization must remain available even if automatic synchronization is enabled.

## **8.5 Conflict resolution**

Use optimistic concurrency control with record versions and base versions.

Resolution rules:

| Situation                 | Expected behavior                               |
| ------------------------- | ----------------------------------------------- |
| Different fields modified | Automatically merge where safe                  |
| Same field modified       | Create conflict                                 |
| Record deleted remotely   | Warn before retaining local edits               |
| Field removed remotely    | Preserve historical values and flag local edits |
| Form version changed      | Validate against compatible form versions       |
| Attachment uploaded twice | Deduplicate using checksum                      |

Never use simple last-write-wins as the default strategy for company data.

# **9. User interface workflows**

## **9.1 Adding a field through Settings**

## **Settings → Form Fields**

**Company Registration Form**

Active

**Company Name**

Text · Required

**Industry**

Dropdown · Optional

**Annual Revenue**

Currency · Optional

&#x20;Add field

Conceptual settings screen. The production interface must support editing, reordering, archiving, and removal.

Workflow:

1. Open Settings.
2. Select Company Forms.
3. Select the desired organization form.
4. Select Add Field.
5. Enter field name and display label.
6. Select field type.
7. Configure properties.
8. Configure validation and conditional logic if needed.
9. Save draft.
10. Preview.
11. Publish.

## **9.2 Removing a field**

1. Open Settings → Company Forms.
2. Select the form.
3. Select the field.
4. Select Remove.
5. Application checks existing data and dependencies.
6. Application displays the consequences.
7. User selects Archive or Permanent Delete.
8. User confirms.
9. Form version is updated.
10. Audit history is recorded.

## **9.3 Registering a company**

1. Open Companies or Map.
2. Select Add Company.
3. Application loads the published form version.
4. User completes dynamically generated fields.
5. User adds repeating entries as needed.
6. User uploads photographs.
7. User chooses geographical coordinates.
8. User saves.
9. Application validates and stores the record.
10. Marker appears immediately.
11. Synchronization is scheduled if required.

## **9.4 Editing company information**

When editing a company, the application must:

- Load its original form version.
- Determine whether a newer published version exists.
- Offer an appropriate migration or update path.
- Preserve existing values.
- Display validation errors next to the relevant fields.
- Save changes locally or centrally depending on connectivity.

An existing company must never silently lose information when its form changes.

# **10. Error handling and validation specifications**

All modules must use a consistent error-handling system.

Errors must be understandable to ordinary users and sufficiently detailed in application logs for developers.

## **10.1 Standard API error format**

All API errors should follow a consistent structure.

```
{
  "error": {
    "code": "FIELD_VALIDATION_FAILED",
    "message": "The company record contains invalid values.",
    "details": [
      {
        "field_id": "field-001",
        "field_name": "company_name",
        "reason": "This field is required."
      }
    ],
    "request_id": "request-uuid"
  }
}
```

## **10.2 Error codes**

| Error code              | Description                      | Expected behavior          |
| ----------------------- | -------------------------------- | -------------------------- |
| AUTH_REQUIRED           | User is not authenticated        | Request login              |
| PERMISSION_DENIED       | Insufficient permissions         | Block operation            |
| FIELD_VALIDATION_FAILED | Invalid field value              | Highlight field            |
| FIELD_NOT_FOUND         | Field does not exist             | Refresh form               |
| FIELD_IN_USE            | Field has dependencies           | Display dependencies       |
| FORM_VERSION_CONFLICT   | Form version mismatch            | Request compatible version |
| DUPLICATE_RECORD        | Possible duplicate company       | Show existing record       |
| INVALID_COORDINATES     | Invalid geographical coordinates | Request correction         |
| FILE_TOO_LARGE          | Attachment exceeds limit         | Explain size limit         |
| UNSUPPORTED_FORMAT      | Unsupported import file          | Explain supported formats  |
| SYNC_CONFLICT           | Conflicting changes              | Open resolution screen     |
| NETWORK_UNAVAILABLE     | Server unreachable               | Queue permitted changes    |
| STORAGE_FULL            | Insufficient local storage       | Warn and offer cleanup     |
| DATABASE_ERROR          | Database operation failed        | Roll back transaction      |
| IMPORT_PARTIAL_FAILURE  | Some records failed              | Display import report      |

## **10.3 Validation requirements**

### **Field validation**

- Required fields cannot be empty.
- Numeric fields must contain valid numbers.
- Integer fields cannot accept decimal values.
- Date values must be valid dates.
- Email values must follow valid syntax.
- URLs must be properly formatted.
- Dropdown values must belong to configured options.
- Coordinates must be within geographical limits.
- Formula expressions must be valid.
- Repeating sections must obey configured minimum and maximum entries.

### **Coordinate validation**

Latitude:

\\[ -90 \leq latitude \leq 90 \\]

Longitude:

\\[ -180 \leq longitude \leq 180 \\]

The system must reject invalid coordinates before saving.

### **File validation**

The system must validate:

- File extension.
- MIME type.
- File size.
- File integrity.
- Checksum.
- Security scanning where available.

Never rely on file extensions alone to determine whether a file is safe.

## **10.4 Transaction and recovery requirements**

If a company contains several values and multiple attachments, saving must be treated as a coordinated operation.

The application must not leave a partially saved company record.

If the operation fails:

- Roll back the database transaction.
- Preserve the user's unsaved form input where possible.
- Report which operation failed.
- Allow retry.
- Avoid creating duplicate attachments or records.

For offline operations, the local database transaction and operation queue insertion must be atomic.

# **11. Import and export implementation specifications**

## **11.1 Import mapping engine**

The import module must support dynamic field mapping.

The user must be able to:

- Match incoming columns to existing fields.
- Create new fields during import.
- Ignore unwanted columns.
- Change data types where conversion is safe.
- Preview converted values.
- Save reusable mapping templates.

Example:

**Import field mapping**

Illustrative configuration

| **Source column** | **Destination field** |
| ----------------- | --------------------- |
| Business Name     | Company Name          |
| Industry Type     | Industry              |
| GPS Latitude      | Latitude              |
| GPS Longitude     | Longitude             |
| Staff Count       | Number of Employees   |

## **11.2 Import processing**

Import jobs should have the following statuses:

- Uploaded.
- Analyzing.
- Awaiting field mapping.
- Validating.
- Ready.
- Processing.
- Completed.
- Completed with errors.
- Failed.
- Cancelled.

Large files must be processed in batches.

The application must report the total number of records, imported records, skipped records, and failed records.

## **11.3 Export processing**

Exports must use the current or explicitly selected form version.

The export module must preserve:

- Field identifiers.
- Field labels.
- Data types.
- Geographical coordinates.
- Relationships where supported.
- Repeating sections.
- Attachment references.
- Form metadata.

GeoJSON must represent companies as Point features.

KML/KMZ must preserve company names, descriptions, coordinates, and supported styles.

CSV and XLSX must support flattening repeating sections into separate worksheets or related tables, rather than silently discarding repeated values.

## **11.4 Full application backup**

A full backup must include:

- Company records.
- All form definitions and versions.
- Archived field definitions.
- Users and organization configuration, subject to security policy.
- Company attachments.
- Relevant map metadata.
- Application settings.
- Synchronization metadata where necessary for recovery.

A backup must be encrypted or protected appropriately.

Restoration must include a validation stage before overwriting any existing data.

# **12. Map management and geographical functionality**

## **12.1 Worldwide coverage**

The application must support:

- Entire-world maps.
- Individual countries.
- Multiple countries.
- Administrative regions.
- Cities.
- Custom geographical boundaries.
- User-imported geographical datasets.

Coverage must be determined by the map datasets installed on the user's device.

The application must not assume that worldwide coverage is available merely because the map engine supports worldwide coordinates.

## **12.2 Map management settings**

Settings → Map Management must support:

- Add map dataset.
- Import map dataset.
- Download map dataset.
- Remove map dataset.
- Enable/disable dataset.
- Rename dataset.
- Change dataset priority.
- View coverage area.
- View zoom-level coverage.
- View storage consumption.

## **12.3 Map rendering requirements**

The map interface must support:

- Mouse-wheel zoom.
- Drag panning.
- Zoom buttons.
- Full-screen.
- Map rotation.
- North arrow.
- Scale indicator.
- Coordinate display.
- Company markers.
- Marker clustering.
- Multiple layers.
- Layer visibility.
- Map style selection.

## **12.4 Geographical search**

The map module should support spatial queries:

- Companies within a radius.
- Companies within a drawn polygon.
- Companies within a selected administrative area.
- Companies within the current viewport.
- Companies near a selected company.

Use PostGIS spatial queries on the server and SQLite spatial extensions or suitable local spatial indexing for desktop offline queries.





## **14.2 Reliability**

- All saved records must survive application restart.
- Local operations must be transactionally persisted.
- Synchronization must be recoverable.
- Database corruption must be detected where possible.
- Failed imports must not leave incomplete records.
- Backups must be restorable.
- Archived data must not be unintentionally destroyed.

## **14.3 Security**

- Enforce permissions on the backend.
- Isolate organizations.
- Encrypt network communication.
- Protect authentication tokens.
- Validate all user-generated input.
- Validate imported files.
- Restrict access to attachments.
- Record privileged actions.
- Protect local databases and backups.
- Apply retention policies.

## **14.4 Accessibility and usability**

- Keyboard navigation.
- Visible focus indicators.
- Clear form validation messages.
- Accessible field labels.
- Resizable map panels.
- Configurable interface language.
- Configurable date, number, and coordinate formats.

# **15. Definition of done**

A development ticket cannot be marked complete merely because its interface has been implemented.

Every ticket must meet the following conditions:

1. Functionality is implemented.
2. Permissions are enforced.
3. Input validation is implemented.
4. Errors are handled.
5. Unit tests are passed.
6. Relevant integration tests are passed.
7. Offline behavior is verified where applicable.
8. Database migrations are included where necessary.
9. API documentation is updated where necessary.
10. User interface behavior is tested.
11. No existing functionality is broken.
12. Documentation is updated.


## **16.2 Deployment requirements**

The production environment should include:

- HTTPS certificates.
- Database backups.
- Automated database migrations.
- Application logging.
- Error monitoring.
- Health checks.
- File storage monitoring.
- Database maintenance.
- Synchronization monitoring.
- Backup restoration testing.



# **18. Recommended development priorities**

My recommendation is to implement the application in this order:

**First development release**

Foundation

1. Desktop and web infrastructure.
2. Authentication, organizations, and permissions.
3. Settings menu.
4. Advanced dynamic form builder.
5. Company registration and management.
6. Local databases and offline persistence.

   **Second development release**
7. Interactive map and markers.
8. Map data management.
9. Map navigation controls.
10. Company search and filtering.

    **Third development release**
11. Import and export.
12. Synchronization.
13. Conflict resolution.
14. Multi-user testing.
15. Production deployment.


# 2. Core Functional Requirements

The application must include the following key modules:

1. Interactive map.
2. Business registration and management.
3. A dynamic tool for creating business forms.
4. User management.
5. Roles and permissions.
6. Map layers and geographic datasets.
7. Offline-capable database and storage.
8. Automatic and manual synchronization.
9. Data import and export.
10. Application settings.
11. Audit history.
12. Backup and restore.



The architecture must provide:

- Shared business logic between desktop and web.
- Secure communication with the central backend.
- Local storage and offline functionality.
- Multi-user access.
- Organization-level data separation.
- Reliable synchronization.
- Support for future expansion.

# 4. INTERACTIVE MAP MODULE

The map is one of the most important parts of the application.

## 4.1 Map navigation

The map must support:

- Mouse-wheel zoom.
- Click-and-drag panning.
- Zoom-in and zoom-out buttons.
- Full-screen mode.
- Map rotation.
- North arrow.
- Scale indicator.
- Coordinate display.
- Current location display where supported.
- Reset orientation.
- Return to default map view.

## 4.2 Company markers

Each registered company must appear on the map at its geographical location.

The map must support:

- Individual company markers.
- Custom marker icons.
- Different marker colors.
- Categories and marker styles.
- Marker clustering when many companies are close together.
- Marker selection.
- Marker filtering.
- Marker visibility controls.
- Multiple map layers.


- Company name.
- Company address.
- Coordinates.
- Company category.
- Registration information.
- All relevant custom form fields.
- Uploaded photographs.
- Attached documents.
- Other available company information.


## 4.3 Map coverage

The system must support geographical data for:

- Worldwide coverage.
- Individual countries.
- Regions.
- Cities.
- Custom geographical areas.



## 4.4 Map layer management

Users with appropriate permissions must be able to:

- Add map layers.
- Remove map layers.
- Rename layers.
- Enable and disable layers.
- Change layer order.
- Import geographical datasets.
- Download supported map datasets.
- View dataset coverage.
- Manage map settings.

# 5. COMPANY MANAGEMENT MODULE

Users must be able to create, view, edit, search, archive, restore, and manage company records.

## 5.1 Company registration

Company registration must use a configurable form.

A company record should support:

- Company name.
- Company address.
- Country.
- Region.
- City.
- Postal code.
- Latitude and longitude.
- Company category.
- Contact information.
- Telephone number.
- Email address.
- Website.
- Description.
- Photographs.
- Documents.
- Additional custom fields.

The system must not restrict the company record to a fixed set of fields.

All additional fields must be configurable through the form builder.

## 5.2 Company location

Users must be able to:

- Select a location directly on the map.
- Enter geographical coordinates.
- Edit the location.
- View the location on the map.
- Search for companies by geographical area.
- Search by radius or map boundaries where supported.

Coordinates must use WGS84.

# 6. DYNAMIC FORM BUILDER

**This is a critical feature and must be implemented as a fully functional form builder, not a fixed registration form.**

Authorized users must be able to design and modify company registration forms without changing the application source code.

## 6.1 Creating fields

A permitted user must be able to:

1. Open the form builder.
2. Add a new field.
3. Give the field a name.
4. Select its field type.
5. Configure its properties.
6. Choose whether it is mandatory or optional.
7. Choose its position in the form.
8. Assign it to a section.
9. Save the form.
10. Preview the form.
11. Publish the form.

## 6.2 Supported field types

The system must support:

- Short text.
- Long text.
- Integer.
- Decimal number.
- Currency.
- Date.
- Time.
- Date and time.
- Yes/No.
- Checkbox.
- Single-choice dropdown.
- Multiple-choice dropdown.
- Email.
- Telephone.
- Website URL.
- Address.
- Geographical coordinates.
- Image upload.
- File attachment.
- Rating.
- Formula/calculated field.
- Relationship field.
- Repeating section.

The architecture should allow additional field types to be introduced in the future.

## 6.3 Field configuration

Users must be able to configure:

- Field name.
- Display label.
- Description.
- Placeholder.
- Default value.
- Required/optional status.
- Validation rules.
- Minimum and maximum values.
- Dropdown options.
- Visibility.
- Editability.
- Searchability.
- Filterability.
- Position and order.
- Associated section.
- Conditional visibility.

## 6.4 Editing and removing fields

Users with the appropriate permissions must be able to:

- Rename fields.
- Change field labels.
- Change field configuration.
- Reorder fields.
- Move fields between sections.
- Add fields.
- Archive fields.
- Remove fields from active forms.






# 7. SETTINGS MODULE

The application must include a comprehensive Settings menu.

Users with the appropriate permissions must be able to manage:

- Organization settings.
- Users.
- Roles.
- Permissions.
- Company forms.
- Form fields.
- Form sections.
- Field options.
- Company categories.
- Marker styles.
- Map settings.
- Map datasets.
- Import settings.
- Export settings.
- Synchronization settings.
- Storage settings.
- Backups.
- Audit history.
- Application settings.

Settings must be organized clearly and be easy to navigate.



# 9. OFFLINE FUNCTIONALITY

Offline operation is a fundamental requirement.

The application must continue to support its essential business functions without an internet connection.

Users must be able to:

- Open the application.
- Access previously synchronized company records.
- View available offline maps.
- Search locally stored companies.
- Create company records.
- Edit company records.
- Add photographs and attachments.
- Change company locations.
- Use locally available forms.
- Save changes locally.



# 13. DATA IMPORT AND EXPORT

The application must support:

- CSV.
- Excel/XLSX.
- JSON.
- GeoJSON.
- KML.
- KMZ.
- ZIP packages containing supported data.

Import functionality must include:

- File analysis.
- Column mapping.
- Field matching.
- Field creation where permitted.
- Data validation.
- Preview before import.
- Duplicate detection.
- Import progress.
- Error reporting.
- Partial-failure reporting.
- Import history.

Export functionality must support:

- Exporting selected companies.
- Exporting all authorized company records.
- Exporting selected fields.
- Exporting geographical data.
- Exporting attachments where appropriate.
- Preserving data relationships as far as the format allows.

The system must also support full backups and restoration.

# 14. SECURITY AND DATA PROTECTION

The system must implement:

- Secure authentication.
- Secure session handling.
- Organization-level data separation.
- Permission checks on the backend.
- Encrypted network communication.
- Secure local storage where appropriate.
- Protected attachments.
- Audit logging.
- Backup protection.
- Input validation.
- File type and size validation.
- Protection against unauthorized data access.

All important administrative actions must be recorded in the audit history.

Examples include:

- Creating or deleting users.
- Changing permissions.
- Publishing forms.
- Removing fields.
- Importing records.
- Exporting records.
- Changing map configurations.
- Restoring backups.

# 15. ERROR HANDLING

The application must provide understandable error messages.

Important error conditions include:

- Unauthorized access.
- Insufficient permissions.
- Invalid field values.
- Missing required fields.
- Duplicate company records.
- Invalid coordinates.
- Unsupported file formats.
- Files exceeding size limits.
- Insufficient storage.
- Network unavailability.
- Synchronization conflicts.
- Database failures.

If a save operation fails, the application must preserve the user's unsaved information whenever possible.

The system must avoid silently discarding user data.


- Offline operation.
- Multiple simultaneous users.
- Large company datasets.
- Large map datasets.
- Synchronization failures.
- Conflict resolution.
- Database recovery.
- Permission enforcement.
- Form version compatibility.
- Import/export accuracy.

# 17. DEVELOPMENT PHASES

The project should be developed in clearly defined phases.

**Phase 1 – Foundation**
- Project architecture.
- Desktop and web application foundations.
- Backend.
- Database.
- Authentication.
- Organization structure.
- Basic permissions.

**Phase 2 – Company management**
- Company registration.
- Company editing.
- Company search.
- Location selection.
- Company details.

**Phase 3 – Dynamic form builder**
- Create fields.
- Edit fields.
- Rename fields.
- Remove/archive fields.
- Configure field types.
- Configure sections.
- Validation.
- Conditional logic.
- Repeating sections.
- Form versioning.

This phase is critical and must receive sufficient development and testing time.

**Phase 4 – Interactive mapping**
- Map engine.
- Markers.
- Clustering.
- Map controls.
- Layers.
- Geographical searches.
- Offline map support.

**Phase 5 – Offline functionality**
- Local database.
- Local company records.
- Offline forms.
- Offline attachments.
- Local map data.

**Phase 6 – Synchronization**
- Automatic synchronization.
- Manual synchronization.
- Conflict detection.
- Conflict resolution.
- Synchronization monitoring.

**Phase 7 – Import/export and administration**
- Import tools.
- Export tools.
- Settings.
- User management.
- Audit logs.
- Backups.

---

# FILE 2 OF 8: `15_FULL_SPECIFICATION.md`

# GeoCorp GIS — Definitive Technical and Functional Specification

Document ID: 15
Version: 1.0
Date: 2026-11-21
Status: Delivered and verified
Audience: developers, maintainers, auditors, migration teams

---

## Document status conventions used throughout

Every feature, endpoint, screen and behaviour in this document carries one of four labels:

- **IMPLEMENTED** — present in the running code, reachable from the user interface or the public API, and exercised by at least one automated test or a manual verification recorded in section 13.6 (verification) or section 15 (evidence log).
- **PARTIAL** — present and working, but with a documented gap: a simplified algorithm, a stubbed follow-up step, or a UI surface that does not cover every field the backend stores.
- **PLANNED** — designed and named in the product requirements, but not present in the code. Where a PLANNED item has a placeholder in the code, the placeholder's location is given.
- **UNAVAILABLE** — cannot exist in the current deployment environment for an environmental reason (no PostgreSQL server, no WebGL in a headless browser, no external tile server on a restricted network).

A sentence that states a behaviour without a label describes an IMPLEMENTED behaviour in the section it appears, unless the surrounding text says otherwise.

---

## 1. Project overview, architecture and technology stack

### 1.1 What the product is

GeoCorp GIS is a multi-tenant, offline-capable geographic information system for managing company records. It provides four things in one product:

1. A directory of company records, each with a category, a status, free-text attributes, an optional location and an arbitrary set of custom fields defined per organization.
2. A dynamic form engine, where an administrator designs a form (sections, fields, validation rules, options), publishes it as an immutable numbered version, and every company record then stores its custom values against that form version.
3. An interactive map that plots every located company as a category-coloured marker, clusters them at low zoom, and offers a details panel, filters, a coordinate picker and an offline tile option.
4. An operations surface: import/export in six formats, backup and restore of the whole organization, a synchronization centre with conflict handling, an audit log, role-based user management, and organization settings.

The system is a demonstration-and-production-hybrid build: everything described below runs on SQLite out of the box and on PostgreSQL 15 with PostGIS in production, and the code contains both paths.

- Overall product: **IMPLEMENTED**
- Multi-tenant isolation by organization: **IMPLEMENTED** (every business table carries organization_id; every org-scoped route resolves the organization and verifies membership before reading or writing).
- PostgreSQL + PostGIS deployment: **PARTIAL** — the schema, migration command, validation command and geometry column creation all exist and are covered by a test that runs against SQLite metadata only. A live PostgreSQL server was not available in the build environment, so the migration path has not been executed end to end. Label: PARTIAL.

### 1.2 Repository layout

The codebase lives in the directory `geocorp/` with four top-level parts.

- `geocorp/backend/` — the FastAPI service. Python package `app/` with fifteen top-level modules — `main`, `config`, `database`, `deps`, `security`, `models`, `schemas`, `seed`, `seed_demo`, `sample_data`, `taxonomy_defaults`, `gazetteer`, `sync_engine`, `import_parsers`, `postgres` — and a `routers/` subpackage with fourteen route modules: `auth`, `organizations`, `settings`, `forms`, `companies`, `categories`, `attachments`, `map_datasets`, `tiles`, `sync`, `import_export`, `audit`, `backup`, `diagnostics`. Also `tests/` with twelve test modules and 73 tests, `scripts/` with two cleanup utilities, `requirements.txt`, the SQLite database file `app.db`, and the `storage/` tree for uploads, backups and map data.
- `geocorp/frontend/` — the React single-page application. TypeScript and TSX source in `src/`: 19 page components, a component library, three map-related modules, an API client, offline database helpers, session and permission providers, a field-type registry, and static PWA assets in `public/`. Vite builds it to `dist/`.
- `geocorp/desktop/` — a Tauri 2 shell that wraps the built frontend in a native window. Configuration only plus a Rust main and lib stub.
- `geocorp/verification/` — the browser and Node test harness: 13 Playwright suites, a screenshot capture script, and the captured screenshot set.

A separate directory `geocorp_gis/` holds the delivery documentation set (documents 01 to 14 plus this document and a README index). It is not part of the running system.

### 1.3 Runtime topology

Three processes make up a running development deployment.

1. The API server: Uvicorn serving the FastAPI application object `app.main:app` on port 8000, bound to 0.0.0.0. It owns the database, the file storage and all business logic. **IMPLEMENTED**
2. The web server: the Vite development server on port 5173, bound to 0.0.0.0, with `allowedHosts: true` and a proxy rule that forwards every path beginning `/api` to `http://127.0.0.1:8000`. **IMPLEMENTED**
3. Optionally, a static tile server for the proof-of-concept map pack (`geocorp_gis/poc/serve_mbtiles.py`) on port 8765. Not required by the application; the production path serves tiles from the API itself. **IMPLEMENTED but optional**

The browser talks only to the origin it was loaded from. In development that is port 5173, and the proxy forwards API calls; in a packaged deployment the frontend `dist/` is served by any static file server with the same `/api` proxy rule, or by the Tauri shell. Direct calls to port 8000 from the browser are possible because the API enables CORS for the configured origins.

### 1.4 Backend technology stack

- Web framework: FastAPI 0.115.6. **IMPLEMENTED**
- ASGI server: Uvicorn 0.34.0 with the `standard` extras (includes httptools, uvloop where available, websockets). **IMPLEMENTED**
- ORM: SQLAlchemy 2.0.36 in 2.0 style — `DeclarativeBase` via `declarative_base()`, `Session` objects, `select`-free query style using `db.query(...)` for brevity. **IMPLEMENTED**
- Validation and serialization: Pydantic 2.10.4 and pydantic-settings 2.7.1 for environment-driven configuration. **IMPLEMENTED**
- Authentication tokens: PyJWT 2.10.1, HS256. **IMPLEMENTED**
- Password hashing: the `bcrypt` package directly, with a SHA-256 pre-hash. `passlib` is listed in requirements for historical reasons but is not used at runtime (see 11.2). **IMPLEMENTED**
- Multipart uploads: python-multipart 0.0.20. **IMPLEMENTED**
- Spreadsheet support: openpyxl 3.1.5 for XLSX import and export. **IMPLEMENTED**
- HTTP client: httpx 0.28.1, used by the basemap tile proxy to fetch upstream tiles and by the test suite as the TestClient transport. **IMPLEMENTED**
- Production database driver: psycopg 3.1 or newer with the binary extra. **IMPLEMENTED (installed; activated only by a postgresql+psycopg DATABASE_URL)**
- Test runner: pytest 8.3.4. **IMPLEMENTED**

### 1.5 Frontend technology stack

- UI library: React 18.3 with ReactDOM 18.3 client rendering. **IMPLEMENTED**
- Language: TypeScript 5.7, strict settings via `tsc -b`. **IMPLEMENTED**
- Build tool: Vite 5.4 with the React plugin. Version 5 is deliberate: Vite 8 requires Node 22 or newer, and the target environment runs Node 20. **IMPLEMENTED**
- Routing: react-router-dom 6, browser history mode. **IMPLEMENTED**
- Styling: Tailwind CSS 3.4 with a custom theme (brand colour scale, ink neutrals, surface and line tokens, an explicit z-index scale, card and pop shadows), PostCSS and Autoprefixer. **IMPLEMENTED**
- Mapping engine A: Leaflet 1.9 with leaflet.markercluster 1.5 for clustering, plus `@types/leaflet` and `@types/leaflet.markercluster`. **IMPLEMENTED**
- Mapping engine B: MapLibre GL 4.x with vector/raster styles and built-in clustering. **IMPLEMENTED**
- Offline storage: IndexedDB accessed through a small hand-written wrapper (no library), plus Cache Storage for the service worker. **IMPLEMENTED**
- Icons: 54 hand-authored inline SVG icon components in `src/icons.tsx`. No icon font, no external icon package. **IMPLEMENTED**
- Fonts: system font stack only; nothing is fetched from a font CDN. **IMPLEMENTED**

### 1.6 Desktop technology stack

- Shell: Tauri 2 with the `tauri-plugin-shell` plugin. **IMPLEMENTED (scaffold)**
- Window: title "GeoCorp GIS", 1440 by 900 logical pixels, resizable, not fullscreen.
- Content Security Policy in the desktop configuration: `default-src 'self'; img-src 'self' data: blob: https://*.tile.openstreetmap.org; style-src 'self' 'unsafe-inline'`.
- Development behaviour: runs `npm run dev -- --host 127.0.0.1 --port 5173` before launching and loads `http://127.0.0.1:5173`.
- Build behaviour: runs `npm run build` and bundles `frontend/dist`.
- Packaging of installers: **PARTIAL** — the configuration requests all bundle targets, but no installer was produced in the build environment because the Rust toolchain and platform packaging tools were not installed there.

### 1.7 Architectural decisions that shape everything else

- Single API prefix. Every business endpoint lives under `/api/v1`. Two unversioned endpoints exist outside it: `GET /health` returns `{"status": "ok", "service": "geocorp-gis-api"}` and `GET /` returns the service name, version and a link to `/docs`. **IMPLEMENTED**
- Organization scoping is explicit, not implicit. The caller identifies the tenant on every request (header, query parameter, or a claim inside the token). The server verifies the caller is a member of that tenant, then loads the caller's role for that tenant and checks one permission code. This triple — resolve tenant, verify membership, check permission — is implemented as a single FastAPI dependency factory `require_permission(code)` and is used by every business route. **IMPLEMENTED**
- The audit trail is written by the same handler that performs the write, in the same database transaction context, through one helper function `audit(...)`. There is no middleware-level audit. **IMPLEMENTED**
- Both map engines are first-class. The page holds two implementations behind one state switch and falls back automatically when WebGL is missing. **IMPLEMENTED**
- Offline-first is a client property, not a server one. The browser writes to IndexedDB, appends to a local operation queue, and pushes queued operations to `/api/v1/sync/push` when connectivity returns. The server owns the authoritative version number per company and detects conflicts by comparing the client's base version with the server's current version. **IMPLEMENTED**
- Nothing depends on JavaScript `eval`. The formula field evaluator is a hand-written tokenizer and recursive-descent parser restricted to arithmetic, comparison-free numerics, five functions and two constants. **IMPLEMENTED**

---

## 2. Complete feature inventory

This section is the master list. Later sections explain how each feature behaves. Counts are exact.

### 2.1 Identity, tenancy and access control

- Password login with an email and password, issuing a JWT and an HttpOnly session cookie. **IMPLEMENTED**
- Session restore on page load that survives disappearing Web Storage by falling back to IndexedDB and to the server cookie. **IMPLEMENTED**
- Sign out that clears local storage, the IndexedDB mirrors and the server cookie. **IMPLEMENTED**
- Multi-organization membership with an in-header organization switcher that reloads the page when the tenant changes. **IMPLEMENTED**
- Two seeded organizations: "GeoCorp" (slug `geocorp`) and "Metro" (slug `metro`). **IMPLEMENTED**
- 34 permission codes in ten groups, four seeded role presets, and a role editor that can create, edit, duplicate and delete roles with arbitrary permission sets. **IMPLEMENTED**
- Server-side permission enforcement on 26 distinct permission codes used by routes; the frontend additionally hides controls the user cannot use. **IMPLEMENTED**
- Permission list delivered to the client by `GET /api/v1/auth/me` for the active organization, cached in Web Storage and IndexedDB so the UI degrades gracefully offline. **IMPLEMENTED**

### 2.2 Company records

- List all companies of the organization, optionally including archived ones. **IMPLEMENTED**
- Create a company with 19 accepted request fields (name, category, status, registration number, establishment date, contact person, telephone, email, website, region, postal code, description, address, city, country, latitude, longitude, custom field values, form link); the stored row adds an identifier, the tenant, a form version, a version counter, archive flag and audit stamps. **IMPLEMENTED**
- Read one company including its derived sync status and its attachment list. **IMPLEMENTED**
- Patch any subset of fields with automatic version increment and automatic re-geocoding on city change. **IMPLEMENTED**
- Soft archive, restore, and permanent delete of a single company. **IMPLEMENTED**
- Bulk archive, bulk restore and bulk permanent delete by id list. **IMPLEMENTED**
- Server-side geocoding from city name through a built-in offline gazetteer of 73 cities. **IMPLEMENTED**
- Client-side city autocomplete from a bundled table of 72 cities (the server gazetteer minus `severn`), and a Leaflet map picker for manual coordinates; the equivalent server endpoint exists for API consumers but the interface does not call it. **IMPLEMENTED**
- Attachment upload (7 accepted content types, 25 MB limit, SHA-256 checksum, deduplicated file name) and download. **IMPLEMENTED**
- Attachment browsing with an image lightbox and document links, inside the map details panel. **PARTIAL** — the company detail page keeps an unused attachment state variable, so the focused attachment controls are the map panel's; the detail page shows the form record only. See 3.6 for the exact split.
- Filter by free-text search (name, city, category, contact person), by category and by status, sort by name, city or version, and toggle archived visibility on the client. **IMPLEMENTED**
- Pagination at 20 rows per page. **IMPLEMENTED**
- Saved filters: name a filter set, reuse it with one click, delete it. **IMPLEMENTED**
- Open the selected companies on the map through a deep link. **IMPLEMENTED**

### 2.3 Dynamic forms

- Form list, creation, rename and description edit. **IMPLEMENTED**
- Draft schema editing with sections and fields, in two independent editors (the Forms screen's quick editor and the Form Builder). **IMPLEMENTED**
- 61 registered field types in nine categories, each with a builder entry and a runtime input control. **IMPLEMENTED**
- Field properties: display label, internal key, type, required flag, option list, formula expression, rating maximum, and repeating-section sub-fields. **IMPLEMENTED**
- Field-level archive that flags the field in the schema, hides it from entry, and keeps stored values. **IMPLEMENTED**
- Publish that freezes the draft into an immutable numbered version and normalizes sections and fields into queryable rows. **IMPLEMENTED**
- Version history listing with version number, publish time, publisher and field count. **IMPLEMENTED**
- Form duplication and form archive. **IMPLEMENTED**
- Rendering of a published form for a company record, in read-only and entry modes, with per-field validation and inline error messages. **IMPLEMENTED**
- Formula fields evaluated from other field keys without `eval`. **IMPLEMENTED**

### 2.4 Interactive map

- Leaflet engine with OpenStreetMap raster tiles proxied through the API. **IMPLEMENTED**
- MapLibre engine with a raster style built at runtime and GeoJSON clustering. **IMPLEMENTED**
- Automatic fallback to Leaflet when WebGL is unavailable, with an inline explanation banner. **IMPLEMENTED**
- Category-coloured circular markers carrying the company initials, sized 28 px normally and 34 px when selected, with a gold border and blue ring on selection. **IMPLEMENTED**
- Marker clustering at `maxClusterRadius: 45` with cluster bubbles coloured by the dominant child category, sized in three steps (34, 40, 46 px) and spiderfied at maximum zoom. **IMPLEMENTED**
- Hover tooltip showing name, category and city. **IMPLEMENTED**
- Click popup with name, category chip, status chip, truncated description, address, telephone, email, six-decimal coordinates and two actions ("View Full Details", "Edit"). **IMPLEMENTED**
- Right-hand details panel with overview, copyable coordinates, dynamic custom fields, photographs and documents, and record metadata. **IMPLEMENTED**
- Floating filter stack: name-or-city search, category select, status select, marker visibility toggle, label toggle, company list toggle and an add-company shortcut. **IMPLEMENTED**
- Navigation controls: zoom in, zoom out, reset to the default view (42.6977, 23.3219 at zoom 11), fit all visible markers, fullscreen. **IMPLEMENTED**
- Live zoom and cursor WGS84 readout in the bottom-right corner, metric scale bar in the bottom-left. **IMPLEMENTED**
- Synchronized company list column on wide screens that drives the same selection state as the map. **IMPLEMENTED**
- Unlocated-records disclosure beneath the map with links to the company detail pages. **IMPLEMENTED**
- Mobile collapse of the filter stack behind one "Filters & list" button. **IMPLEMENTED**
- Deep link `/map?companies=id1,id2` that focuses those records, opens the panel and zooms. **IMPLEMENTED**
- Offline MBTiles tile packs: upload an `.mbtiles` file, read its zoom range and bounds, download its tiles into IndexedDB, render from IndexedDB when the network is blocked, clear the cache. **IMPLEMENTED**
- GeoJSON overlays drawn as blue vectors with circle markers for point features. **IMPLEMENTED**

### 2.5 Import and export

- Import from CSV, XLSX, JSON, GeoJSON, KML and KMZ, parsed on the server. **IMPLEMENTED**
- Four-step import wizard: choose file, map columns, preview and validate, import. **IMPLEMENTED**
- Automatic header-to-field mapping from 8 target fields with alias lists. **IMPLEMENTED**
- Row-level pre-flight validation in the browser (missing name, non-numeric coordinates, out-of-range coordinates) surfaced as a counted issue list. **IMPLEMENTED**
- Import execution that creates companies, skips rows without a name, and counts geocoded rows. **IMPLEMENTED**
- Export to CSV, XLSX, JSON, GeoJSON, KML and KMZ with scope controls: category, search text, include-archived, bounding box, explicit id list. **IMPLEMENTED**
- Export columns fixed at id, name, category, description, address, city, country, latitude, longitude for the tabular formats. **IMPLEMENTED**
- GeoJSON and KML/KMZ emit only located records; CSV, XLSX and JSON emit every matching record, with empty coordinate cells for unlocated ones. **IMPLEMENTED**
- Every export is written to the audit log with format, count, category, query text and bounding box, under the action verb `export`. **IMPLEMENTED**
- Import of a company's custom form values from a spreadsheet: **PLANNED** — the import maps only the nine core fields; `custom_fields_json` is not populated by import.

### 2.6 Synchronization

- Local operation queue in IndexedDB keyed by a generated UUID, with `create` and `update` operations for companies. **IMPLEMENTED**
- Manual flush that pushes queued operations one at a time and stops at the first conflict or transport error. **IMPLEMENTED**
- Automatic flush trigger through a "Sync now" button in the header and in the Synchronization Centre. **IMPLEMENTED**
- Server-side duplicate suppression by operation id (replayed operations report `duplicate`). **IMPLEMENTED**
- Optimistic concurrency: each push carries the client's base version; a base version behind the server's version creates a conflict record instead of overwriting. **IMPLEMENTED**
- Conflict list and two resolutions ("Keep local" applies the client values and bumps the version; "Keep server" just marks the record resolved). **IMPLEMENTED**
- Retry of pending and failed operations by replaying them through the sync engine. **IMPLEMENTED**
- Version history of synchronized records (entity type, entity id, version, device, timestamp). **IMPLEMENTED**
- Automatic background synchronization on reconnect or on a timer: **PLANNED** — the settings screen stores an "Automatic Synchronization" toggle and a "Synchronization Interval (minutes)" value, but no timer reads them. Synchronization happens when the user presses a sync control, or when the Sync Centre is opened.

### 2.7 Operations, administration and observability

- Backup that produces a ZIP per organization containing a manifest, the SQLite database file, and the stored attachments and map data, with a SHA-256 checksum of the database recorded in the manifest. The storage walk covers every tenant's files, so an archive over-includes; treat it as tenant-wide data access (7.6, 8.13). **IMPLEMENTED**
- Backup listing with size and creation time, download, and manifest verification. **IMPLEMENTED**
- Restore from an uploaded ZIP that is validated (readable ZIP, present and parseable manifest) before anything else happens. **PARTIAL** — the archive is verified and the action is audited, but the database is not replaced: the endpoint returns `restored: true` with the note "Database replacement requires the restore worker". No restore worker exists. A restore therefore does not change data.
- Audit log with the newest 100 entries per organization, filterable only by nothing (it is a flat list), showing time, user, action, entity and details. **IMPLEMENTED**
- Notification list, unread marking and "mark all read". **PARTIAL** — the storage, endpoints and screen all work, and the header bell shows a badge derived from the offline queue rather than from notifications; no code path currently creates a notification row (the helper `notify()` exists in `app/routers/settings.py` but has no callers).
- Diagnostics endpoint that logs a client boot report (version, URL, user agent, storage availability flags, collected errors, header presence) to the server log. **IMPLEMENTED**
- Map data management: create a dataset record in one of five nominal formats, upload an MBTiles file, attach a GeoJSON overlay, toggle a dataset active or inactive, rename it, delete it (which also removes its stored file). **IMPLEMENTED**
- Offline storage statistics: dataset count, total bytes, and the number of tiles cached in the browser. **IMPLEMENTED**

### 2.8 Settings and preferences

- 17 settings tabs covering organization information, user preferences, users and roles, categories, statuses, marker colours and icons, forms and custom fields, map preferences, layers and datasets, offline storage, synchronization, import/export, backup, storage management, appearance, language and regional preferences, and application information. **IMPLEMENTED for the organization-information and preferences forms; PARTIAL overall** — see 3.21: the settings object is a free-form JSON document on the organization, the API stores and merges whatever keys the client sends, and the screen writes all tabs into that one document. Tabs that describe behaviour (for example the sync interval or the offline storage limit) do not change the behaviour of any other screen; they persist the intent only.
- Organization identity fields: name, registration number, type, country, region, city, address, telephone, email, website, default language, time zone, date format, currency and description. They are stored only in the settings document; the `organizations` table's own `name` column is not updated by this tab, so renaming the tenant through Settings does not change the name shown in the sidebar and the header. **PARTIAL**
- Theme toggle between light and dark, applied by adding a `dark` class to the document root and persisted under the storage key `geocorp.theme`. **PARTIAL** — the toggle and the class change work; the majority of screens use explicit light-surface tokens rather than dark variants, so dark mode changes only the surfaces that declare dark variants.
- Language and regional preference fields: **PARTIAL** — values are stored; the interface is English-only and no translation layer exists.

### 2.9 Platform and delivery features

- Progressive web app: web app manifest, installable icon, service worker with app-shell caching and cache-first tile caching. **IMPLEMENTED**
- Offline behaviour for company data: companies read from IndexedDB when the API is unreachable and merged with the server list when it is; queued writes replay later. **IMPLEMENTED**
- Desktop shell: **PARTIAL** as described in 1.6.
- Proof-of-concept MBTiles generator and server under `geocorp_gis/poc/`. **IMPLEMENTED (tooling, not part of the app)**
- Automated verification: 73 backend tests and 13 browser/Node suites. **IMPLEMENTED** — see section 13.6 and the evidence log in section 15.

### 2.10 Explicitly unavailable capabilities

- Real-time collaboration and live cursors: **UNAVAILABLE** — no websocket transport, no presence service.
- Server-side scheduled jobs (nightly backups, retention pruning, automatic conflict retries): **UNAVAILABLE** — the application has no scheduler and no worker process.
- Email delivery of notifications or password resets: **UNAVAILABLE** — no mail transport is configured and no reset endpoint exists.
- External geocoding providers (Nominatim, Google, Mapbox): **UNAVAILABLE by design in this build** — the gazetteer is deliberately local so that the feature works with no network. Replacing it is a documented follow-up (section 14).
- Shapefile, DXF, DWG, or raster image import: **UNAVAILABLE** — the map-data screen lists "shapefile" as a format label, but no parser exists for it.
- Full-text search across custom field values on the server: **UNAVAILABLE** — search runs in the browser over name, city, category and contact person only.

---
## 3. Every screen, component, control and interaction

### 3.0 How to read this section

Each screen entry states: the route, who can reach it, what it loads and from which endpoints, every visible control in reading order with its exact label text, what each control does, the states it can show (loading, empty, error, success) and the cross-screen effects it has. Controls that differ between desktop and mobile are called out where they differ and are summarised again in section 12.

Global facts that apply to every screen:

- The application is a single React tree. Navigation between screens never reloads the page except when the organization is switched (an intentional full reload) or when a deep link opens a new browser tab.
- Every authenticated screen renders inside the application shell described in 3.2, so it inherits the header, the sidebar, the mobile drawer, the toast host and the global keyboard shortcut.
- Data loading follows one pattern: a screen calls one or more API functions in an effect, stores results in local component state, and renders a page-level loading indicator (`PageLoading` with a screen-specific label), an empty state (`EmptyState` with title, description and optional action) or an error banner (`role="alert"`, red border) while data is absent. Fifteen screens additionally use the shared retry hook, which retries a failed load every 2 seconds up to 30 times (about 60 seconds) and also retries immediately on the browser `online` event, on the `geocorp:api-ok` event and on the `geocorp:authed` event.
- Errors raised by the API client surface as an `ApiError` carrying the HTTP status and the server's `detail` string. Screens put that message into their inline error banner or into a toast, never into a browser alert, with a small set of exceptions where a native `window.confirm` or `window.prompt` is used instead: six confirmations and one prompt, listed in 3.23.

### 3.1 Sign-in screen (`/login` — rendered whenever the app is not authenticated)

Layout: a two-column grid on large screens (below the `lg` breakpoint, 1024 px, the brand panel is hidden and the form takes the full width). Left column: brand panel with a translucent radial-gradient decoration, the GeoCorp glyph in a rounded square, the product name, a one-line description, and three feature bullets. Right column: the sign-in card, centred, maximum width approximately 26rem.

Controls, in order:

- "Email" field, required, `type=email`, placeholder `you@company.com`, pre-filled with `admin@geocorp.io`. **IMPLEMENTED**
- "Password" field, required, `type=password`, placeholder eight bullets, pre-filled with `admin123`, `autoComplete="current-password"`. **IMPLEMENTED**
- Primary submit button, full width, large size, label "Sign in" and "Signing in…" while the request is in flight (with a spinner replacing the label). **IMPLEMENTED**
- Inline error banner above the button when the request fails; the message is the server's detail, so a wrong password shows "Invalid email or password" and a deactivated user shows "Account deactivated". **IMPLEMENTED**
- "Demo accounts" card below the form with a "Seeded" badge and three rows, one per demo user: the email in monospace, the role name underneath, and the word "use" on the right. Clicking a row fills the email and password fields and clears any error. **IMPLEMENTED**

Behaviour:

- Submitting calls `POST /api/v1/auth/login` with the email and password. On success the client stores the returned token and the first organization id, stores the user, opens the server session cookie (the server sets it), notifies the application root through the `onLogin` callback, navigates to `/`, and the root then dispatches `geocorp:authed` so every provider reloads its data. **IMPLEMENTED**
- The form is a real `<form>` so the Enter key submits. **IMPLEMENTED**
- The screen does not show a "forgot password" link and there is no password reset flow. **PLANNED** (no reset endpoint exists).

### 3.2 Application shell (header, sidebar, drawer, overlays)

The shell wraps every authenticated screen. It is the only place where global navigation, global search, the online indicator, the sync shortcut, the theme switch, notifications, settings and the profile menu live.

#### 3.2.1 Left sidebar — desktop only (visible from the `md` breakpoint, 768 px)

Two widths: 15rem expanded, 4rem collapsed, with a 150 ms transition. **IMPLEMENTED**

- Header strip, 3.5rem tall: a menu button (`IconMenu`) on the left that toggles collapse, with the accessible label and tooltip "Collapse sidebar" or "Expand sidebar"; when expanded, the product name "GeoCorp GIS" and, underneath in small type, the current organization name.
- Four collapsible sections in this order, each rendered as a button with the section icon, the section label in 11 px uppercase, a count badge of visible items, and a chevron that rotates when open. Clicking toggles the section; the section is force-opened whenever the current route belongs to it. Only sections with at least one visible item are rendered.
  - "Overview" — contains Dashboard, Interactive Map, Companies (needs `companies.view`), Company Categories (needs `companies.view`).
  - "Build & Data" — Forms (needs `forms.view`), Form Builder (needs `forms.edit`), Map Data / Offline Maps (needs `maps.manage`), Import / Export (needs `data.import`).
  - "Operations" — Synchronization Centre (needs `settings.sync.manage`, carries the pending-count badge), Users and Permissions (needs `settings.users.manage`), Backup and Restore (needs `settings.backup.manage`), Audit History (needs `settings.audit.view`), Archive / Recycle Bin (needs `companies.view`).
  - "System" — Notifications (no permission), Settings (needs `settings.view`), Help and Documentation (no permission).
- Each item is a router link with the item icon, the label and, for the Synchronization Centre, an amber pill showing the number of queued local operations when that number is greater than zero. The active item gets the darker brand background and full-opacity white text; inactive items are 80 percent white and lighten on hover. A link is active when the path equals the target, or starts with the target followed by a slash, except the Dashboard link which must match exactly.
- Collapsed mode: the sidebar shows only icons grouped by section with the section icon as a small divider; hovering an icon shows its label as a native tooltip.
- Footer strip, expanded mode only, pinned to the bottom: the signed-in user's display name, the organization name under it, and a "Sign out" button. The navigation list is a scroll container with `min-h-0` so the footer never overlaps it on short viewports.

#### 3.2.2 Header bar (all breakpoints, sticky, 3.5rem tall)

Left to right:

- On screens narrower than `md`, a hamburger button that opens the mobile drawer and two brand lines ("GeoCorp GIS" and the organization name). **IMPLEMENTED**
- Organization switcher — rendered only when the caller belongs to more than one organization. A button labelled with the current organization's name truncated to 10rem, with a chevron. Clicking opens a menu of organizations with the active one checked; choosing one stores the new organization id and performs a full page reload. **IMPLEMENTED**
- Global search: a form containing a search input with the placeholder `Search companies…  ( / )` and the accessible label "Search companies". Submitting (Enter) navigates to `/companies?search=<text>`; an empty query does nothing. Pressing `/` anywhere outside a text input focuses this field. **IMPLEMENTED**
- Online/offline pill: green dot and "Online", or amber dot and "Offline", driven by the browser's connectivity events. Hidden below `md`. **IMPLEMENTED**
- "Last sync <time>" text (or "Not synced yet"), hidden below `lg`. Updated when a manual sync completes. **IMPLEMENTED**
- "Sync now" button, visible only with `settings.sync.manage`: flushes the local queue, spins while running, and shows an amber badge with the queued count when greater than zero. **IMPLEMENTED**
- Theme switch button with tooltip "Toggle light / dark" and the accessible label of the same text; swaps the sun and moon icons. **IMPLEMENTED**
- Notifications bell with `aria-haspopup="menu"`, `aria-expanded`, a red dot when the queue is non-empty. Clicking opens a popover panel anchored to the right, maximum width 20rem: a "Notifications" title, an amber row "<n> change(s) waiting to synchronize" or an emerald row "All changes are synchronized", a grey row "You are offline. Changes are saved locally." when offline, and a link "Open notifications". Opening the bell closes the profile and organization menus. **IMPLEMENTED**
- Settings icon button linking to `/settings`. **IMPLEMENTED**
- Profile button: avatar circle with the first letter of the user's name (or email), plus a chevron. Opening it shows a menu with a header (name and email) and three items: "Notifications" (navigates to `/notifications`), "My profile" (navigates to `/users`), and "Sign out" in the danger style. Signing out clears the token and organization locally, calls `POST /api/v1/auth/logout` to clear the server cookie, dispatches `geocorp:logout` so the root unmounts the shell, and navigates to `/login`. **IMPLEMENTED**

#### 3.2.3 Mobile navigation drawer (below `md`)

- A floating round button, 3rem diameter, fixed 4rem from the bottom and 1rem from the right, brand background, shadow, accessible label and tooltip "Quick navigation". It is deliberately placed above the safe area to avoid the browser toolbar. **IMPLEMENTED**
- Tapping it opens a full-screen scrim with a 18rem drawer (maximum 85 percent viewport width) sliding from the left: header with product name, organization name and a close button labelled "Close navigation"; the same grouped navigation list; footer with the user's name and a "Sign out" button. Tapping the scrim closes the drawer; tapping inside it does not. Navigating to any route closes it automatically. **IMPLEMENTED**

#### 3.2.4 Global overlays

- Toast host: fixed, bottom-centred on phones and bottom-right 24rem wide from `sm` up, stacked, above everything (z-index 1600). Each toast has a tinted background and border by tone (success, error, warning, info), an icon, the message, a dismiss button, `role="status"`, and disappears after 4000 ms. Toasts are the standard way every screen confirms an action. **IMPLEMENTED**
- Global error boundary around the whole tree: if a render throws, it shows a fallback card with the error message and a "Reload" button instead of a blank page, and reports the error to the diagnostics endpoint. **IMPLEMENTED**

#### 3.2.5 Keyboard shortcuts

- `/` — focus the global company search, unless the focus is inside an input, textarea, select or content-editable element. **IMPLEMENTED**
- `Esc` — close any open modal or drawer (handled by those components). **IMPLEMENTED**
- The Help screen documents both shortcuts. A third shortcut for "new company" is described in a code comment but is not implemented; only `/` is wired. Noted again in 14.

### 3.3 Dashboard (`/`)

Purpose: organization health at a glance plus quick navigation.

Data loaded on mount, in one parallel batch, each with a fallback to an empty list so a single failure cannot blank the page: companies including archived (`GET /companies?include_archived=true`), forms, conflicts, the server sync operation log, and the local IndexedDB queue. **IMPLEMENTED**

Header: title "Dashboard", description "Organization overview and quick navigation.", and three actions — "All companies" (outline, database icon, links to `/companies`), "Form builder" (outline, form icon, links to `/form-builder`), and "Add Company" (primary, plus icon, links to `/companies?new=1`, visible only with `companies.create`). **IMPLEMENTED**

KPI row, four `Stat` cards in a one/two/four column responsive grid:

1. "Total companies" — the number of non-archived companies, with the hint "<n> with coordinates".
2. "Active forms" — the number of forms whose status is `published` and whose active version is set, with the hint "<n> forms total" (singular "form" when one).
3. "Pending sync" — the local queue length plus the number of server operations whose status is `pending` or `failed`. The hint depends on which part is non-zero: "<n> queued on this device", "<n> on the server", or "everything synchronized".
4. "Sync conflicts" — the number of conflicts whose status is not `resolved`, with the hint "needs attention" or "none open".

Two-column area (stacked below `lg`):

- Card "Companies by category": a list of category name, count, and a proportional bar whose width is the count divided by the total active company count, rounded to a percentage, coloured with the taxonomy colour for that category and preceded by a matching dot. Categories are sorted by descending count, and the fallback key is "Uncategorized". An empty state ("No companies yet" / "Add a company to see the breakdown by category.") replaces the list when there is nothing to show.
- Card "Recently updated", with a header action "Open Sync Centre" linking to `/sync`: the eight companies with the highest version number, each a link to the detail page showing a category dot, the name, a subtitle "category · city", and "v<version>" on the right. Empty state "Nothing yet".

Card "Quick actions": a responsive grid (two, three or six columns) of six tiles, each an icon above a label: "Open Map", "Companies", "Categories", "Import / Export", "Sync Centre", "Backup".

Conditional card "Unresolved conflicts", rendered only when open conflicts exist: a "Review" button that raises a warning toast "<n> conflict(s) need review", and a list of conflict rows (refresh icon, "<company> · field <key>", and a "Resolve" link to `/sync`).

Interactions: every element is either informational or a navigation link; the screen writes nothing. **IMPLEMENTED**

### 3.4 Interactive Map (`/map`)

This is the largest screen. It has two engines and a substantial overlay layer.

Data loaded: companies (server list merged with IndexedDB records so queued offline creations appear), map datasets, taxonomy categories and statuses. On the `geocorp:synced` event the company data reloads.

Header: title "Map"; description "<n> located" and, when any exist, " · <n> without coordinates". Actions: a select labelled (accessibly) "Map engine" with options "Engine: Leaflet" and "Engine: MapLibre"; a select labelled "Map style" with options "Style: OpenStreetMap" and "Style: offline packs"; and, with `companies.create`, a primary "Add company" button whose label shortens to "Add" below the `sm` breakpoint. Below the header, when datasets exist, a small line reads "<n> layer(s) enabled · <n> offline tile pack(s)". **IMPLEMENTED**

Body layout: an optional left list column (15rem) on `md` and wider, the map canvas, and an optional right details panel (20rem) on `lg` and wider.

Left column, when the list is toggled on and the engine is Leaflet: a card titled "Companies (<n>)" listing every company that passes the filters; each row is a button showing the name and a second line "category · city", with the selected row highlighted. Clicking a row selects the company, opens its popup, opens the details panel and pans the map to it. An empty list shows "No companies match the filters." A footer action "Add company" appears with `companies.create`. **IMPLEMENTED**

Map canvas overlays (Leaflet engine only):

- Top-left floating filter stack, width from 13rem to 16rem, in a translucent surface card with a pop shadow:
  - On phones only, a full-width toggle button reading "Filters & list" (or "Filters active" when any filter is set) with a chevron; `aria-expanded` and `aria-controls` are set. It collapses or reveals the rest of the stack. **IMPLEMENTED**
  - Search input with placeholder "Filter by name or city". Matches name, city and address, case-insensitively.
  - Category select, accessible label "Filter by category", first option "All categories" then every taxonomy category name.
  - Status select, accessible label "Filter by status", first option "All statuses" then every taxonomy status name. A company without a status is treated as "Active".
  - A row of small toggle buttons: "Markers (<n>)" with an eye icon, or "Markers Hidden" with a crossed eye; "Labels On" or "Labels Off"; "Hide List" or "Company List"; and, with `companies.create`, "Add Company" with a plus icon. Each shows a filled appearance while its condition holds.
- Top-right vertical control stack, one narrow button each, 2.25rem minimum height: "+" (tooltip "Zoom in"), "−" (tooltip "Zoom out"), a refresh icon (tooltip "Reset default view (42.6977, 23.3219 · z11)"), a locate icon (tooltip "Fit all visible markers"), and a maximise icon (tooltip "Toggle fullscreen"). **IMPLEMENTED**
- Bottom-right readout card: "Zoom <n>" in semibold, then "Lat: <value> | Lng: <value>" in monospace to five decimals, or "Lat: — | Lng: —" before the pointer moves. **IMPLEMENTED**
- Bottom-left: the Leaflet metric scale bar (imperial disabled). **IMPLEMENTED**

Marker behaviour:

- Markers are `divIcon`s rendering a circular pin containing the company's initials. Initials are the first two letters of a single-word name, or the first letter of each of the first two words. The pin colour is the taxonomy colour of the company's category, falling back to a fixed palette by name, then to `#475569`. The marker size is 28 px with a 14 px anchor, or 34 px with a 17 px anchor when selected. **IMPLEMENTED**
- Hover raises the marker and shows a Leaflet tooltip reading "<name> · <category> · <city>" (city or an em dash). **IMPLEMENTED**
- With labels on, each marker instead carries a permanent tooltip to the right at a 14 px offset with the company name, using the `gc-marker-label` class. **IMPLEMENTED**
- Clicking a marker selects it (34 px, gold border, blue ring, z-index offset 1000 so it draws above neighbours) and opens a popup with `autoClose: true`, `closeOnClick: false`, maximum width 300 px. The popup body is HTML built by `popupHtml`: a bold name; a row with the category chip in the category colour and the status chip in the status colour; the description truncated to 80 characters with an ellipsis; the address and city joined by a comma; a telephone row prefixed with a phone glyph; an email row as a `mailto:` link; the coordinates to six decimals in tabular numerals; and a two-button footer, "View Full Details" and (with `companies.edit`) "Edit". All values are HTML-escaped before insertion. **IMPLEMENTED**
- "View Full Details" opens the right-hand details panel for that company. "Edit" closes the popup and opens the company modal in edit mode. **IMPLEMENTED**
- Clustering: `L.markerClusterGroup` with `maxClusterRadius: 45`, `spiderfyOnMaxZoom: true`, and no chunked loading (chunked loading defers work through `requestAnimationFrame`, which never fires in a hidden pane and would leave the map empty). Clusters render as a circle whose background is the dominant category colour among the cluster's children, sized 34 px below ten children, 40 px below a hundred, and 46 px above, containing the child count. The element keeps the class `marker-cluster` so external selectors and styles keep matching. **IMPLEMENTED**
- Filtering rebuilds the marker layer from the filtered set; selecting a company updates only the icon and z-offset of the affected markers so an open popup is not closed by a re-render.

Below the map: if any visible company lacks coordinates, a card with a disclosure button "<n> record(s) without coordinates" (`aria-expanded`, rotating triangle), which expands into a list of links to each company's detail page with the city (or "no city") after the name. This exists so records are never silently lost from the map. **IMPLEMENTED**

Company modal: shared with the Companies screen (section 3.8). Saving merges the returned company into the local list without a full reload.

Engine switching:

- Choosing "Engine: MapLibre" first probes WebGL. If it is missing, the engine stays on Leaflet and an amber banner appears: "MapLibre needs WebGL, which this browser does not provide. Using Leaflet." **IMPLEMENTED**
- In the MapLibre engine the map is created with a style built at runtime (a raster source for the basemap, plus one source per active dataset), centred at [23.3219, 42.6977] at zoom 7, minimum zoom 2, maximum 19, with a compact attribution control and a navigation control (with pitch visualisation) at the top-left. Companies are one GeoJSON source with clustering enabled; clicking a cluster eases to its expansion zoom; clicking an unclustered point opens a popup. If MapLibre throws on creation or reports a WebGL error, the shell falls back to Leaflet through the `onFallback` callback. **IMPLEMENTED**
- The Leaflet-only overlays (filter stack, navigation stack, readout, list, details panel) are rendered only for the Leaflet engine; MapLibre provides its own zoom control and popups. This is a deliberate coverage difference, documented as a limitation in section 14.

Tile sources:

- With no active MBTiles pack, the basemap is `L.tileLayer("/api/v1/tiles/osm/{z}/{x}/{y}.png")` with attribution "© OpenStreetMap contributors", maximum zoom 19, and a transparent 1-pixel PNG as the error tile so a failed tile leaves the map clean rather than showing broken images. Tiles are fetched through the API's disk-caching proxy (section 8.17). **IMPLEMENTED**
- With one active MBTiles pack (the first active dataset whose format is `mbtiles`), the tile layer's `createTile` is overridden: it first looks the tile up in IndexedDB, and if present renders from a blob URL, otherwise falls back to `/api/v1/mbtiles/<id>/tiles/<z>/<x>/<y>`; both paths fall back to the network URL on error. The pack's zoom range is read from `/api/v1/mbtiles/<id>/meta` and applied to the layer's minimum and maximum zoom. **IMPLEMENTED**
- Active GeoJSON datasets are drawn as `L.geoJSON` overlays in blue (`#2563eb`) with weight 2 and fill opacity 0.12; point features use `L.circleMarker` with a 5 px radius, white stroke and blue fill instead of Leaflet's default PNG marker (which resolves to a broken asset URL under this bundler). An empty dataset object is skipped. **IMPLEMENTED**
- A second MBTiles dataset that is not the chosen offline pack is added as a plain tile layer over the basemap. **IMPLEMENTED**

Map actions:

- Reset view: `setView([42.6977, 23.3219], 11)`. No-op under MapLibre.
- Fit all visible markers: bounds of every located, filtered company padded by 15 percent. In the MapLibre engine this increments a fit token that the MapLibre component reacts to.
- Fullscreen: requests or exits fullscreen on the map wrapper element; a `fullscreenchange` listener calls `invalidateSize` so the canvas resizes correctly.
- Zoom in and out: current zoom plus or minus one.
- Resize: a window `resize` listener calls `invalidateSize`.

Deep link: the page reads the `companies` search parameter as a comma-separated id list. Once data has loaded on the Leaflet engine, and only once per distinct id set, it either centres on a single record at zoom 14 with its popup open and its panel shown, or fits the bounds of several records with the first one's panel shown. **IMPLEMENTED** and covered by the map suite.

### 3.5 Map company details panel (`MapCompanyPanel`)

Opened from a map popup's "View Full Details" action, from the synchronized list, or by the deep link. Width 20rem, scrollable, with a sticky header.

Header: the company name, a close button labelled "Close details" that clears the selection and the panel, and a subtitle line with the category name.

Sections, in order:

1. **Overview** — the status chip, the city and country, the address, the telephone, the email as a `mailto:` link, and the website as an external link. **IMPLEMENTED**
2. **Location** — the latitude and longitude to six decimals with a "Copy" button that writes "lat, lng" to the clipboard and reports success or failure through a toast, plus a "Center on map" button that calls back into the map to re-centre at zoom 14 and reopen the popup. **IMPLEMENTED**
3. **Custom fields** — the company's linked form rendered read-only by `FormRenderer` in `readonly` mode; each field shows its formatted value (currency with symbol, percentage with a per-cent sign, rating as "x / 5", booleans as Yes or No, multi-values comma-joined, empty as an em dash). When the record has no form, the text "No form assigned to this record." appears. **IMPLEMENTED**
4. **Photographs & Documents** — a flex row of 4rem square thumbnails for every attachment whose content type begins `image/`, each opening a lightbox overlay with the full image on a dark scrim and a close control; and a list of every non-image attachment as a download link showing the file name and size. A "Upload" button (with `companies.edit`) opens a file chooser accepting `image/*,.pdf,.csv,.xlsx,.json`; the file posts to `POST /api/v1/attachments?company_id=<id>` and the list refreshes. Empty state text "No attachments." **IMPLEMENTED**
5. **Record metadata** — the record version, the created and updated timestamps, the sync status as returned by the server ("Pending Sync" or "Synchronized"), and the form version. **IMPLEMENTED**
6. Footer actions: "Edit" (with `companies.edit`) opens the company modal in edit mode; after a successful save the panel closes and the map list updates. **IMPLEMENTED**
### 3.6 Company detail (`/companies/:id`)

Loads the company from IndexedDB first, then replaces it with the server copy if the request succeeds; loads the linked form if the record has a form id. A missing record shows the red alert "Company not found"; a load failure shows the error banner. **IMPLEMENTED**

Header: the company name as the title; description "Company profile, assigned form and record actions."; a back affordance labelled "← Back to companies" that navigates to `/companies`; and four actions:

- "Center on Map" (outline, crosshair icon) opens `/map?companies=<id>` in a new tab. **IMPLEMENTED**
- "Edit core fields" (outline, `companies.edit`) opens the company modal in edit mode. **IMPLEMENTED**
- "Archive" (outline, archive icon) or "Restore" (outline, restore icon) depending on the current state, with `companies.archive`. Archiving asks for confirmation through a `ConfirmDialog` titled with the company name; the row updates in place. **IMPLEMENTED**
- "Delete" (danger, trash icon, `companies.delete`) opens a "Permanently delete company" `ConfirmDialog` that explains the record and its stored values are removed and cannot be restored, with a red confirm button labelled "Delete permanently". **IMPLEMENTED**

Archived banner: when the record is archived, an amber status banner reads "This company is archived and hidden from the map and lists." **IMPLEMENTED**

Body, two columns on `lg` and one below:

- Left card "Core details": a definition list with rows for Category, Status (as a coloured chip), City, Country, Address, Contact person, Telephone, Email, Website, Coordinates ("lat.toFixed(5), lng.toFixed(5)" or "Not set"), Form ("<name> v<version>" or an em dash), Version, and Description (preserving line breaks). Read-only text; editing goes through the modal. **IMPLEMENTED**
- Right card, titled with the form name when a form is assigned:
  - Two badges: "Form version <n>" and the form status (`green` for published, `amber` otherwise), plus the line "Values are never deleted when a field is archived." **IMPLEMENTED**
  - An "Edit responses" button (`companies.edit`) that switches the renderer into entry mode; the button then reads "Save responses" and saves through `PATCH /companies/<id>` with only `custom_fields_json`, writes the company to IndexedDB, and shows the success toast "Responses saved". A "Cancel" button restores the saved values and returns to read-only mode. **IMPLEMENTED**
  - The form itself rendered by `FormRenderer` in read-only or entry mode. When no form is assigned, the card is titled "Form" and explains "No form assigned to this company. Create one on the Forms screen, then edit the company to link it." **IMPLEMENTED**
- Attachment display on this screen: **PARTIAL** — the component keeps an attachments state variable initialised from the API payload, but the page body does not render an attachment list; attachment management is available in the map details panel (3.5). The API and the company payload support it; only the presentation is missing here.

### 3.7 Companies (`/companies`)

Purpose: the searchable, filterable, paginated record table with bulk actions.

Header: title "Companies"; description "Search, filter, sort and manage the company directory."; actions "Save Filter" (outline), "Export" (outline, download icon), and "Add Company" (primary, plus icon, with `companies.create`).

Query-string behaviour: `?search=<text>` seeds the search field; `?new=1` opens the create modal automatically. Both are read once on mount.

Filter bar, wrapping responsively:

- Search input, placeholder "Search name, city, category or contact", wide on large screens.
- Category select: "All categories" plus taxonomy category names.
- Status select: "All statuses" plus taxonomy status names.
- Sort select: "Sort: Name", "Sort: City", "Sort: Version".
- Checkbox "Show archived".
- A counter on the right: "<filtered> of <total>".

Saved filters row, when any exist: the label "Saved filters:" and one pill per saved filter; clicking a pill applies its stored search, category and status.

Bulk action bar, when at least one row is selected (brand-tinted): "<n> selected", "Select all"/"Deselect all", "Open on Map" (crosshair icon), "Bulk Archive" (archive icon, `companies.archive`), and "Clear selection".

Table: a header row with a select-all checkbox, "Name" with a sort glyph, "Category", "Status", "Location", "Coordinates", "v" and "Actions". Each row has: a row checkbox; the name as a link to the detail page with the word "archived" appended in small type when archived; the category with its colour dot; the status as a chip in its colour (default "Active"); the city or an em dash; the coordinates to four decimals or an em dash; the version number right-aligned in tabular numerals; and action buttons — "Edit" (`companies.edit`), and "Archive" or "Restore" (`companies.archive`). The table scrolls horizontally inside a bordered wrapper on narrow screens.

Pagination footer: 20 rows per page, previous and next controls with the page indicator.

States: loading (`PageLoading` "Loading companies…"), empty result ("No companies match" with an explanatory line and an "Add Company" action when allowed), error banner in red.

Interactions and their exact effects:

- Search, category, status and sort filter and order the already-loaded list in the browser (no server round trip). Search matches name, city, category and contact person, case-insensitively.
- Selecting rows is by id in a `Set`; "Select all" selects exactly the currently filtered rows.
- Single "Archive" asks `window.confirm` with "Archive <name>?" then calls `DELETE /companies/<id>` (a soft archive) and reloads the list. Single "Restore" calls `POST /companies/<id>/restore` without confirmation. **IMPLEMENTED**
- "Bulk Archive" asks `window.confirm` with "Archive <n> companies? They can be restored from the Recycle Bin." and then calls `POST /companies/bulk-archive` with the id array, toasting "<n> companies archived", clearing the selection and reloading. **IMPLEMENTED** — corrected in this build: previously the button called the permanent bulk-delete endpoint while claiming to archive.
- "Open on Map" opens `/map?companies=<comma-separated ids>` in a new tab. **IMPLEMENTED**
- "Export" downloads a CSV of all visible records by calling `GET /export?format=csv` and saving the blob as `companies.csv`, then toasting "Export downloaded". **PARTIAL** — it always exports CSV and does not pass the current filters; the Import/Export screen is the place to scope an export.
- "Save Filter" opens a small modal titled "Save Filter" with one field, "Filter name" (hint "Saved filters appear above the table for quick reuse."), placeholder "e.g. Active retailers in Sofia", and Cancel/Save buttons. Saving posts `{name, screen: "companies", filters: {search, category, status}}` to `POST /saved-filters` and refreshes the pill row. **IMPLEMENTED**
- The Create/Edit company modal is shared with the map (3.8). After a successful save the list reloads.
- The screen listens for `geocorp:synced` and `geocorp:imported` to reload.

### 3.8 Company create/edit modal (`CompanyFormModal`)

A modal dialog, maximum width 2xl, scrollable, with a title of "New company" or "Edit company", a close button, and a sticky footer with Cancel and Save.

Fields, in order:

- "Name" (required, spans two columns on wide screens), placeholder "Company name".
- "Category" (a text input with a datalist of existing categories; hint "Pick an existing category so the marker colour stays consistent."), placeholder "e.g. IT & Software".
- "Status" (a select over the taxonomy statuses, defaulting to the record's status or "Active").
- "City" (text input; hint "Type two letters for gazetteer suggestions that fill the coordinates."; placeholder "Start typing for suggestions"). Typing two or more characters shows up to eight suggestions from the local gazetteer beneath the input; choosing one fills the city, the country code, the latitude and the longitude, recentres the embedded picker to zoom 13 and drops a marker.
- "Address" (text input).
- "Country" (text input, two-letter codes, placeholder "BG").
- "Form" (a select of every form in the organization, so the record can be linked to a form; hint "The linked form renders this company's custom fields.").
- "Latitude (WGS84)" and "Longitude (WGS84)" — numeric inputs validated strictly: a value outside −90…90 or −180…180, or a non-number, raises an inline coordinate error in red and is not stored; an empty field clears the coordinate and the error; otherwise the value is rounded to six decimals. **IMPLEMENTED**
- A collapsible map picker ("Choose on map"): a 12rem Leaflet map. Clicking anywhere drops or moves a marker and writes both coordinates to six decimals. The picker invalidates its size on the next animation frame so it renders correctly inside the modal.
- "Description" (textarea).

Footer: "Cancel" closes and discards; "Save" validates and submits.

Save algorithm (important for audit and offline behaviour):

1. Client-side validation: a blank name raises "Name is required"; out-of-range coordinates raise the coordinate error. No request is sent.
2. The payload carries only the nine core fields plus `form_id`.
3. New record: `POST /companies`. On success the record is written to IndexedDB and returned to the caller with the flag `false` (not queued). On a transport failure — an error that is not an `ApiError`, or an `ApiError` with status 0 or 500 or above — the client enqueues a `create` operation with a client-generated UUID and a local copy at version 1, writes it to IndexedDB, and returns it with the flag `true` (queued). A 4xx error is shown to the user and nothing is queued, so server-side validation messages are visible.
4. Existing record: `PATCH /companies/<id>`. On a transport failure it enqueues an `update` operation carrying the record's current version as the base version and writes the optimistic local copy at version plus one.

The caller receives the saved company and a boolean "queued" flag; the map and list use it to update their state and to show an appropriate toast. **IMPLEMENTED**

### 3.9 Company Categories (`/categories`)

Header: "Company Categories"; description "Categories colour the map markers; statuses label the record state. Both are managed per organization." The body is one card containing the shared taxonomy manager (3.10). **IMPLEMENTED**

### 3.10 Taxonomy manager (categories and statuses)

A segmented control with two segments, "Categories" and "Statuses", which switches the managed collection. Both collections share the same row, editor and confirmation behaviour, with the difference that statuses have no icon field. **IMPLEMENTED**

Row list: each row shows a drag handle (the row is HTML-draggable; dropping reorders by calling the reorder endpoint with the new id order), a colour dot, the name, the description in muted small type, a company-count badge ("<n> companies"), the icon name for categories, an "archived" badge when applicable, and three icon buttons with titles "Edit", "Archive" or "Restore" (the label follows the item's state), and "Delete" (danger). **IMPLEMENTED**

Above the list: a button with a plus icon labelled "New category" or "New status" depending on the tab, a "Show archived" checkbox that reloads with archived items included, and an informational line when the user lacks the manage permission: "You do not have permission to manage categories and statuses." **IMPLEMENTED**

Editor modal: fields "Name" (required), "Description", a 12-swatch colour palette (each a button with `aria-label="Colour <hex>"` and a title of the hex value; the selected swatch shows a ring), and, for categories only, a "Marker icon" select with 15 named icons (building, laptop, banknote, factory, zap, truck, pill, coffee, shopping-cart, landmark, train, graduation-cap, briefcase, gamepad-2, box). Buttons "Cancel" and "Save" (full width, loading while saving). **IMPLEMENTED**

Delete confirmation: a `ConfirmDialog` titled "Delete <name>" explaining that deletion is permanent and that items still in use are refused, with a red confirm. The server refuses with 409 and a message naming the number of records in use ("Category is in use by <n> company record(s). Reassign them or archive the category instead."); the dialog closes and the message is shown. **IMPLEMENTED**

Side effects: renaming a category rewrites that category name on every company in the organization in the same request. Reordering changes list order and therefore select order on every screen that lists the taxonomy. Archiving hides the item from pickers but keeps it on existing records. **IMPLEMENTED**

### 3.11 Forms (`/forms`)

Purpose: see the form list, inspect a form's schema, publish it, and manage its lifecycle.

Header: "Forms"; description "Draft, publish immutable versions, and archive without losing historical values."; action "New form" (primary, `forms.create`) which asks for the name through `window.prompt("Form name")` and aborts on a cancelled or blank answer.

Two-column layout: a left card "Forms" listing every form as a button showing the name, a status badge (`green` published, `gray` otherwise), "v<version>" and, when archived, the word "archived" in amber. The selected form is highlighted in brand tint. An empty list shows "No forms yet." **IMPLEMENTED**

Right area, when a form is selected, a card titled with the form name followed by a status badge and "active version <n>", with a row of actions: "Version history", "Duplicate" (copy icon), "Restore", "Archive" (archive icon, disabled without `forms.delete`), "Open Form Builder" (links to `/form-builder`), and "Publish" (primary, disabled without `forms.publish`). **IMPLEMENTED**

Inside that card, two tabs:

- "Design": a wrapping row of quick-add chips, one per registered field type (all 61, each rendered as "+ <type with underscores replaced by spaces>"), disabled without `fields.create`; an "Add section" button; and a read-only outline of the draft schema — one bordered block per section showing the section name and a two-column grid of its fields, each with the label and the type plus " · archived" when flagged. **IMPLEMENTED**
- "Preview": the form rendered in entry mode inside a dashed container, using the draft schema with a local values object, so a designer can try the controls before publishing. **IMPLEMENTED**

Modal "Version history — <form name>" (opened by the action of that name): a table of versions with the version number, publish time formatted for the locale, publisher id when present, and the field count; the footer has a single "Close" button. When there are no published versions the body reads "No published versions yet." **IMPLEMENTED**

Action semantics:

- Quick-add chip: appends a field with key `field_<milliseconds since epoch>`, label equal to the type name with underscores spaced, and `required: false`, to the first section (creating a section named "Main" if the schema has none), then persists the whole schema through `PATCH /forms/<id>`. **IMPLEMENTED**
- Add section: appends `{name: "Section <n+1>", fields: []}` and persists. **IMPLEMENTED**
- Publish: `POST /forms/<id>/publish`; a success toast "Published version <n>" plus a green inline notice; the list reloads so the badge and version update. **IMPLEMENTED**
- Duplicate: `POST /forms/<id>/duplicate`; the copy is named "<name> (copy)", starts as a draft with the same draft schema, and becomes selected. **IMPLEMENTED**
- Archive: `window.confirm('Archive form "<name>"? Historical values are kept.')` then `POST /forms/<id>/archive` (status becomes `archived`). **IMPLEMENTED**
- Restore: `PATCH /forms/<id>` with `{status: "published"}`. **PARTIAL** — this restores the status label but does not re-publish a version; a form archived before ever being published returns to `published` with no active version, and the dashboard's "active forms" count correctly ignores it.
- Version history: `GET /forms/<id>/versions`. **IMPLEMENTED**

### 3.12 Form Builder (`/form-builder`)

Purpose: the full designer. Reads an optional `?form=<id>` parameter to open a specific form.

Header: "Form Builder"; description "Design a form without code. Save a draft, then publish an immutable version that companies are linked to."; actions in order — a form select listing all forms, "Create Form" (outline, plus icon; creates a form named "Untitled form" immediately, with no prompt, and selects it), "Version history" (outline), "Duplicate" (outline, copy icon, needs a selected form), "Archive" (outline, archive icon, needs a selection), "Save Draft" (outline, loading state), and "Publish Version" (primary, disabled when no form is selected or the form has zero fields). **IMPLEMENTED**

When no form is selected, the body is a centred empty state "Select or create a form" with a "Create Form" action. **IMPLEMENTED**

With a form selected, a three-column grid on `lg` and wider (16rem / flexible / 18rem), stacking on smaller screens:

1. **Field Library** card — a small caption "<61> field types in <9> categories"; then, for each of the nine categories in order (Text, Numeric, Date & Time, Selection, Geographic, Media & Files, Structure, Advanced, Organizational), a category heading with its count and a wrapping row of buttons, one per field type, with the type's human label as the button text and the tooltip "Add <label>". Clicking adds that type to the first section. Below the library, a full-width "Add Section" button. **IMPLEMENTED**
2. **Form Canvas** card — header shows "Form Canvas" plus two badges, "<n> fields" and "<n> sections", and a two-button mode switch, "Edit" and "Preview" (eye icon), with the active mode filled. Body: two inputs, "Form name" and "Description". Then either the preview (the draft rendered in entry mode inside a dashed box) or the section stack:
   - Each section is a bordered card with a header strip containing a drag glyph, an inline editable section name input, and three icon buttons: "Move section up" (chevron rotated 180 degrees, disabled on the first section), "Move section down" (disabled on the last), and "Add field to this section" (plus icon, adds a text field).
   - Below the header, the section's fields. An empty section shows "Empty section — use the library or + to add a field."
   - Each field row is draggable and is a click target that selects the field for the properties panel. It shows a drag glyph, the label with a red asterisk when required, a small uppercase type tag, an "archived" badge when flagged (the row is also dimmed), and five icon buttons: "Move up", "Move down", "Duplicate field", "Archive field (keeps history)", "Delete field from draft".
   - A full-width "Add Section" button sits at the bottom of the stack. **IMPLEMENTED**
3. **Field Properties** card — shows "Select a field on the canvas to edit its properties." until a field is selected. Then:
   - "Display label" text input.
   - "Internal key" text input with the hint "Used when saving values. Keep it stable."
   - "Field type" select listing every type as "<label> (<category>)".
   - Checkbox "Required".
   - When the type declares options: an "Options" textarea, one option per line; the value is split on new lines, trimmed and filtered for blanks, then stored as a plain string array in `config.options`.
   - For type `formula`: a "Formula expression" input with the hint "Refer to other keys in braces, e.g. {employees} * 12". For type `rating`: a "Maximum" numeric input.
   - For repeating types (`repeating`, `repeating_section`): an "Entry fields" list where each sub-field shows its label and type with a "Remove" button, plus a composer row — a type select, a label input with placeholder "Label", and an "Add" button that appends `{key: "<type>_<slugified label>", label, type, required: false}`.
   - A trash button that deletes the field from the draft. **IMPLEMENTED**

Modal "Version history": the published versions of the selected form with version, date and field count; it closes with a single button. **IMPLEMENTED**

Save and publish: "Save Draft" writes name, description and the whole section model through `PATCH /forms/<id>` with `draft_schema_json`; "Publish Version" calls the publish endpoint, which needs at least one field (the button is disabled when the field count is zero). **IMPLEMENTED**

Drag and drop: field rows are draggable; dropping one on another moves the dragged field to the drop target's position within the same section. Dragging across sections is not supported. **PARTIAL**

### 3.13 Import / Export (`/import-export`) and Data (`/data`) — one screen, two routes

Both routes render the same component; the sidebar links to `/import-export`, and `/data` exists as an alias reachable by URL only. This is deliberate so older links keep working.

The screen has two cards.

**Import card.** The card's header area carries a four-step progress strip: "File", "Map fields", "Preview & validate", "Import". Each step is a numbered circle; completed steps show a tick, the current step is filled brand, future steps are grey; labels collapse on narrow screens leaving just the circle. **IMPLEMENTED**

Step 1 (no file parsed yet):

- "Source format" select with CSV, XLSX, JSON, GEOJSON, KML, KMZ (accessible label "Source format"). **IMPLEMENTED**
- A dashed drop-target style button, minimum height 5.5rem, with an upload icon, the text "Choose a file" or the chosen file's name, and a caption showing the size in kilobytes or the accepted extensions "CSV, XLSX, JSON, GeoJSON, KML or KMZ". It opens the hidden file input (`accept=".csv,.xlsx,.json,.geojson,.kml,.kmz"`). **IMPLEMENTED**
- Primary "Parse file" button, disabled until a file is chosen, with a spinner while uploading. **IMPLEMENTED**
- Helper text: "Files are parsed on the server, so XLSX, KML and KMZ work too. Missing coordinates are filled from the city name." **IMPLEMENTED**

Steps 2 and 3 (file parsed, not yet imported):

- A row of badges: the file name and "<n> rows, <m> columns".
- A two-column area on large screens. Left: a table "Source column" / "Maps to", one row per source column, with a select per row listing "— skip —" and the eight target fields ("Name *", "Category", "Description", "Address", "City", "Country", "Latitude", "Longitude"), pre-selected from the server's suggested mapping. The select's accessible label is "Map <column>".
- Right: a "Validation" summary box with rows "Rows", "Mapped columns" and "Issues" (the issue count is amber when non-zero, emerald when zero); an amber note "<n> column(s) will be skipped: <names>" when any column is unmapped; and a list of up to four row-level issues in the form "Row <n> · <field>: <reason> ("<value>")" followed by "…and <n> more". The checks are: an empty name ("Required field is empty"); a latitude or longitude that is not a number ("Not a number"); a latitude outside −90…90; a longitude outside −180…180. **IMPLEMENTED**
- Below, a preview table headed "Preview (first <n> rows)" showing the parsed rows with the original column headers, cells truncated at 12rem.
- Footer: "Cancel" (ghost, resets everything), "Back" (outline, returns to step 1 keeping the file), and the primary action "Import <n> rows" with a check icon, which posts the mapped rows to `POST /import/execute`.

Step 4 (after import): an emerald success panel with a tick badge, the heading "Import complete" and the line "Imported <n> companies · <s> skipped · <f> failed · <g> geocoded from city names", plus an "Import another file" button that resets the wizard. The screen also dispatches `geocorp:imported` and `geocorp:synced` so the Companies and Map screens refresh. **IMPLEMENTED**

Note on the counters: the server returns `created`, `skipped` and `geocoded`. The client reads a `failed` value the server does not send, so "failed" always displays as 0. There is no per-row failure counter; a row either creates a company or is skipped for having no name. Label: **PARTIAL (display artefact)**, documented in 14.

**Export card**, titled "Export companies" with a small blue badge "§11.2" (a traceability marker to the master specification section for export scope):

- "Format" select (hint "Tabular exports use the form's human-readable labels."), with the same six formats.
- "Category" select ("All categories" plus taxonomy names).
- "Search" input, placeholder "Name, city or address".
- "Bounding box" input with the hint "minLng,minLat,maxLng,maxLat — optional" and placeholder "23.2,42.6,23.5,42.8".
- Checkbox "Include archived records".
- Primary button "Export <FORMAT>" that calls `GET /export` with the chosen scope, saves the response blob as `companies.<ext>` and toasts "Exported <FORMAT>". A bad bounding box returns 400 and its message is shown. **IMPLEMENTED**

Note on the hint text: the stated hint about human-readable labels describes intent; the actual tabular columns are the nine fixed core fields listed in 2.5, not form labels. The column list in section 8.10 is authoritative.

### 3.14 Map Data / Offline Maps (`/map-data`)

Header: "Map Data / Offline Maps"; description "Import geographical datasets and offline tile packs, then enable them as map layers." **IMPLEMENTED**

Card "Offline storage": four inline facts — "<n> datasets", "<n.nn> MB stored", "<n> tiles cached offline", and the note "Tiles are served locally and stay available with no connection."; on the right, two outline buttons: "View storage usage" (raises an informational toast explaining the split between browser and server storage) and "Clear unused map storage" (purges the IndexedDB tile store, refreshes the count and toasts "Removed <n> cached tiles."). **IMPLEMENTED**

Card "Add a layer": a "Dataset name" input with placeholder "e.g. Bulgaria roads"; a "Format" select over GEOJSON, MBTILES, KML, KMZ, SHAPEFILE (accessible label "Format"); a primary "Add Layer" button (needs `maps.import`); an outline "Import MBTiles" button opening a hidden input that accepts `.mbtiles,.zip`. "Add Layer" creates the dataset record with the chosen format and no data. "Import MBTiles" uploads the file as a new dataset named from the file with format `mbtiles` and `is_active` true. **IMPLEMENTED** — note that only the `geojson` and `mbtiles` formats have rendering support; `kml`, `kmz` and `shapefile` are accepted as labels and stored as dataset records without content, a cosmetic gap recorded in 14.

Card "Active layers", body flush: an empty state "No map datasets" when none exist; otherwise a list where each row shows the dataset name, a format badge, the size in MB, a status line (for MBTiles, the zoom band and the tile count read from the pack; for GeoJSON, whether an overlay is attached), and controls: a toggle to enable or disable the layer (calls `PATCH /map-datasets/<id>` with `is_active`), "Import GeoJSON" (opens a file chooser, parses the file in the browser and posts it to `POST /map-datasets/<id>/geojson`), and "Remove" (asks `window.confirm('Remove layer "<name>"?')` then deletes the dataset and its stored file). For MBTiles rows, the embedded `OfflineTiles` control is rendered: a zoom-range chip "z<min>–<max>", "<n> tiles in pack", a "Download for offline" button (disabled while downloading), "Clear cached tiles", and "Stop" (enabled only while downloading). Downloading enumerates every tile between the pack's bounds and zoom band, capped at 2000 tiles, fetching each through the API and storing the blob in IndexedDB, reporting progress through a callback; individual tile failures are ignored and the run completes with the message "Cached <n> tiles for offline use." Clearing reports "Removed <n> cached tiles for <name>." **IMPLEMENTED**

### 3.15 Synchronization Centre (`/sync`)

Header: "Synchronization Centre"; description "Pending operations, conflicts and version history for this organization."; actions "Retry failed" (outline, needs `settings.sync.manage`) and "Sync now" (primary, refresh icon, same permission). **IMPLEMENTED**

Data loaded: the server operation log (`GET /sync/pull`), conflicts (`GET /sync/conflicts`, filtered client-side to status `open`), the local IndexedDB queue, and version history (`GET /sync/history`). Reloads on the `geocorp:synced` event. **IMPLEMENTED**

Offline banner: when the browser reports offline, an amber status panel reads "Offline — <n> operation(s) are waiting in this browser and will push automatically on reconnect." **PARTIAL** — nothing pushes automatically; the sentence overstates the behaviour. The queue pushes on the next "Sync now" press after reconnection. Recorded in 14.

Four stats: "Pending local" (queue length), "Server operations" (log length), "Open conflicts", "Version records".

Card "Conflicts": empty state "No open conflicts" with "Changes from every device agree."; otherwise one amber row per conflict with a warning icon, the company name, the line "Field <key>: local v<l> vs server v<s>", and two buttons: "Keep local" and "Keep server". Resolving toasts "Resolved <company> (local)" or "(server)" and reloads. **IMPLEMENTED**

Card "Server operations", with an amber badge "<n> pending/failed" in the header when any exist: a list of up to twenty operations, each with a status icon (red alert for failed, amber refresh for pending, green tick for done), the first eight characters of the operation id in monospace, the words "<op_type> <entity_type>", and a status badge (red, amber or green). Empty state "No operations".

Card "Version history": up to twenty version records, each with the first eight characters of the entity id, the entity type, a blue "v<n>" badge, and the timestamp on the right. Empty state "No synchronized versions yet" with "Version records appear after the first successful sync."

### 3.16 Users and Permissions (`/users`)

Header: "Users and Permissions"; description "Organization-scoped role-based access control. Permissions are enforced by the backend, not only hidden in the UI."; actions "Create Role" (outline, plus icon) and "Add User" (primary, plus icon). **IMPLEMENTED**

Two tabs with counts in the labels: "Members (<n>)" and "Roles (<n>)".

Members tab: a table with the columns Member, Email, Role and Status, and per-row actions. The role is shown as a select listing every role so an administrator can change a member's role inline (the select is widened so long role names fit); choosing a different role calls `PATCH /organizations/users/<id>` with the new `role_id`. Status is a badge (active or inactive). A remove action calls `DELETE /organizations/users/<id>` after confirmation and removes the membership row without deleting the user account. Empty state "No members" with "Invite a colleague to collaborate in this organization." **IMPLEMENTED**

Roles tab: one card per role with the name, description, a permission count, and actions "Edit" (opens the role editor), "Duplicate" (`POST /organizations/roles/<id>/duplicate`, creating "<name> (copy)"), and "Delete" (refused with 409 while any member still has the role; the message names the member count). **IMPLEMENTED**

Modal "Add User": fields "Email" (required), "Name", "Temporary password" (required, hint "The user should change this on first sign-in." — no change-password screen exists, see 14), and "Role" (select over roles). Saving posts `POST /organizations/users`; a duplicate email returns 409 "User already exists". **IMPLEMENTED**

Modal "Create Role" or "Edit <name>", maximum width 3xl: fields "Role name" (required) and "Description"; then the 34 permission codes grouped into five blocks — Companies, Forms & fields, Map, Data, Settings & administration. Each block header shows the label and a "Select all"/"Deselect all" toggle that adds or removes the whole block. Each code is a checkbox labelled with the monospaced code itself (for example `companies.archive`). Footer: "Cancel" and "Save role" (disabled while the name is blank). Saving posts or patches the role with its permission array. **IMPLEMENTED**

### 3.17 Backup and Restore (`/backup`)

Header: "Backup and Restore"; description "A backup is a complete ZIP: database, uploaded files and map data. Restoring replaces the current organization data."; actions "Restore Backup" (outline, upload icon, needs `backup.restore`, opens a `.zip` chooser) and "Download Full Backup" (primary, backup icon, needs `backup.create`). **IMPLEMENTED**

Stat row: "Backups stored", "Total size" in megabytes, "Last backup" as a locale date-time from the newest archive.

Card "Backup history" (with a history icon in the title), body flush: empty state "No backups yet" with "Create a backup to protect your organization data."; otherwise a table with columns Archive, Created, Size, Verification and Actions. The archive name is monospaced; size is in kilobytes to one decimal. Verification shows a green "Verified" badge once verified in this session, otherwise "Not verified". Row actions: "Verify" (calls `GET /backup/verify?name=…`; on success the badge becomes Verified and a note reads "<name>: archive intact, manifest present."; on failure the note carries the error), "Download" (fetches the archive through `apiFetch` and saves the blob), and "Restore" (opens the restore confirmation with that archive's name). **IMPLEMENTED**

Restore confirmation dialog, titled "Restore backup": explains that restoring replaces the organization data with the archive, advises creating a fresh backup first, and states the action is audited; the confirm button reads "Replace Organization Data". Confirming posts the chosen file to `POST /backup/restore` as multipart form data, shows a green "Restored from <name>" status panel and toasts "Backup restored". **PARTIAL** — the server validates the archive and audits the action but does not replace data; the UI message therefore announces more than happened.

Card "Restore safety": three bullets — restoring requires the `backup.restore` permission and explicit confirmation; the archive is validated before anything is replaced; create a fresh backup before restoring so you can roll back.

### 3.18 Audit History (`/audit`)

Header: "Audit log"; description "Every create, edit, export, archive and deletion in this organization, newest first." **IMPLEMENTED**

A single flush table with columns Time, User, Action, Entity and Details. Time is locale-formatted; the user is the email captured at write time (so the row survives user deletion); the action is a badge tinted by its verb — create green, update blue, export blue, login grey, delete red, restore amber, archive amber, any other verb grey; the entity column shows "<type> <short id or em dash>"; details render the JSON payload as compact key-value text. The server returns the newest 100 rows for the organization. Empty state "No audit entries" with "Actions taken in the app will appear here." **IMPLEMENTED**

There are no filters, no date range and no pagination on this screen. **PARTIAL** (the API accepts only a `limit`), recorded in 14.

### 3.19 Archive / Recycle Bin (`/archive`)

Header: "Archive / Recycle Bin"; description "Archiving is the non-destructive removal method. Historical values and audit records are preserved." **IMPLEMENTED**

Three tabs: "Companies", "Forms", "Categories & Statuses".

- Companies tab: an empty state "No archived companies"; otherwise a table of archived companies with columns Name, Category, Status, City, Updated and Actions, where each row has "Restore" (outline, restore icon) and "Delete permanently" (danger). Restore calls `POST /companies/<id>/restore` and removes the row. Permanent delete opens a `ConfirmDialog` titled "Permanently delete company" explaining the record and its stored values are removed permanently; on confirm it calls `POST /companies/<id>/permanent-delete`. **IMPLEMENTED**
- Forms tab: an empty state "No forms" with "Forms you create will be listed here."; otherwise a table with columns Form, Status, Published version and Archived fields. The status cell shows a green "Published" badge when the record has an active version, otherwise a grey "Draft" badge. There are no per-row actions here; forms are restored from the Forms screen. Note that the endpoint behind this tab returns **every** form of the tenant, archived or not, so the tab is a form inventory with an archived-field count rather than a list of archived forms; its own empty-state text ("Forms you create will be listed here") reflects that. **IMPLEMENTED (with a naming mismatch)**
- Categories & Statuses tab: an empty state "Nothing archived"; otherwise a list of archived categories and statuses, each with its colour dot, name, a grey kind badge ("category" or "status") and a "Restore" button that calls the taxonomy archive endpoint with `archived: false` and reloads the taxonomy context so pickers update. **IMPLEMENTED**

### 3.20 Notifications (`/notifications`)

Header: "Notifications"; action "Mark all read" (outline, check icon, disabled while the unread count is zero). **IMPLEMENTED**

A list of notification rows: a kind icon, the title, the body text, a locale timestamp, and an unread indicator. The screen calls `POST /notifications/read-all` and reloads. Empty state "No notifications". **PARTIAL** — as noted in 2.7, no code path creates notification rows yet, so in a fresh deployment this screen is always empty.

### 3.21 Settings (`/settings`)

Header: "Settings"; description "All settings are saved to the organization and applied on the next load."; action "Save Settings" (primary, disabled without `settings.organization.manage`, spinner while saving). When the user lacks that permission, an amber status banner reads "You can read these settings but need settings.organization.manage to change them." **IMPLEMENTED**

A horizontally scrolling tab strip with seventeen tabs; the strip auto-scrolls the selected tab into view with a smooth animation and hides its scrollbar. Tabs and contents:

1. **Organization Information** — a three-column form on large screens: Organization Name, Registration Number, Organization Type, Country, Region, City, Address, Telephone, Email, Website, Default Language, Time Zone (hint "IANA name, e.g. Europe/Sofia"), Date Format, Currency (hint "ISO 4217 code, e.g. EUR"), and a full-width Description textarea. The card header carries a badge with the current organization name or "This organization".
2. **User Preferences** — Default Landing Page (hint "/map or /companies"), Preferred Language, and two toggles: "Email me when a synchronization finishes" and "Email me about unresolved conflicts".
3. **Users and Roles** — a short card summarising the member and role counts and linking to the Users screen.
4. **Company Categories** — the taxonomy manager restricted to categories.
5. **Company Statuses** — the taxonomy manager restricted to statuses.
6. **Marker Colors and Icons** — the taxonomy manager with both collections for colour and icon editing.
7. **Forms and Custom Fields** — a card summarising the form count and the total field count with a link to the Forms screen.
8. **Map Preferences** — Default Map Style (hint "streets / satellite / terrain"), Default Zoom (hint "1–19"), Default Marker Size, Default Coordinate Format ("decimal or DMS"), Default Measurement Units ("metric or imperial"), Default Map Position ("lat,lng"), and four toggles: "Show marker labels by default", "Cluster markers by default", "Show the metric scale bar", "Show live cursor coordinates".
9. **Map Layers and Datasets** — a card listing the dataset count and active count with a link to Map Data.
10. **Offline Map Storage** — four toggles ("Enable Offline Mode" with the description "Cache data and tiles for use without connectivity", "Automatic Cache Management", "Store Attachments for Offline Use", "Offline Map Storage") and an "Offline Storage Limit (MB)" text field.
11. **Synchronization Settings** — toggles "Automatic Synchronization", "Synchronize Attachments", "Retry Failed Operations", "Conflict Notifications", and a "Synchronization Interval (minutes)" field.
12. **Import / Export Settings** — "Maximum Import File Size (MB)", "Default Export Format", and toggles "Detect Duplicates on Import" and "Validate Coordinates on Import".
13. **Backup Settings** — "Backup Retention (number of archives)", and toggles "Automatic Backups", "Verify Backups after Creation", "Backup Notifications".
14. **Storage Management** — "Storage Quota (MB)", and toggles "Warn at 80% Storage Usage" and "Compress Attachments".
15. **Appearance** — "Accent Color" (hint "hex value"), "Table Density" ("compact or comfortable"), "Font Size" ("small, medium or large"), and toggles "Sidebar Collapsed by Default", "Dark Mode", "Follow System Theme".
16. **Language and Regional** — "Language", "Region", "Number Format", "First Day of Week".
17. **Application Information** — a read-only definition list: Application "GeoCorp GIS", Version "1.0.0", Organization (the stored name), Organization ID (the active tenant id), Storage "IndexedDB + server", Coordinates "WGS84 / EPSG:4326".

Save semantics: the whole settings object is sent as one `PUT /api/v1/settings` with a `settings` object; the server merges it into the organization's `settings_json` (top-level keys replaced wholesale, keys not sent preserved) and audits the key list. **IMPLEMENTED**

What the settings actually control: **PARTIAL** — the settings document is data. Of the seventeen tabs, only the taxonomy tabs (4, 5, 6) change behaviour, because they write taxonomy records rather than settings keys. No other screen reads a settings key; the map defaults (centre 42.6977, 23.3219, zoom 11, clustering on, scale bar on, labels off) are constants in code. This is restated in 14 so no reader expects otherwise.

### 3.22 Help and Documentation (`/help`)

Header: "Help and Documentation"; description pointing at the in-app topics. **IMPLEMENTED**

Eight topic cards, each a title and a paragraph: "Getting started", "Adding a company", "Categories and statuses", "Building a form", "Working offline", "Import and export", "Backups", "Permissions". A final card "Keyboard shortcuts" documents `/` (focus the global company search) and `Esc` (close a dialog), each shown as a keycap.

### 3.23 Cross-screen elements and shared behaviours

- Toast messages: every mutation reports success or failure through the toast host; failures a screen renders inline (a validation message, a form error) are not duplicated as toasts.
- Loading: `PageLoading` renders three skeleton bars plus a caption; screens set a screen-specific caption ("Loading organization overview…", "Loading companies…", "Loading settings…", "Loading members and roles…", "Loading sync state…", "Loading backups…", "Loading audit log…", "Loading company…").
- Confirmation: actions that need a decision use the shared `ConfirmDialog` — company restore and permanent delete from the detail page and the Recycle Bin, taxonomy delete, role and member removal, and backup restore. Six actions use a native `window.confirm`: single-company archive from the Companies table ("Archive <name>?"), bulk archive ("Archive <n> companies? They can be restored from the Recycle Bin."), form archive on the Forms screen ("Archive form \"<name>\"? Historical values are kept."), form archive in the Form Builder ("Archive this form? Existing company records keep their values."), field archive in the Form Builder ("Archive \"<label>\"? Historical values are preserved."), and map layer removal ("Remove layer \"<name>\"?"). One action uses a native `window.prompt`: the Forms screen's "New form" asks for the name with the prompt text "Form name" and a cancelled or empty answer aborts. The Form Builder's "Create Form" does **not** prompt — it creates a form already named "Untitled form" and selects it, so a designer renames it in the canvas.
- Empty states: every list-based card has one, with a title, a one-line description and, where relevant, a primary action.
- Focus and keyboard: modals and drawers handle `Esc` but do not trap focus; the global `/` shortcut ignores typing contexts; every icon-only control has an `aria-label` and a `title`.
- Shared component library (all in `src/components/ui.tsx`): `PageContainer`, `Section`, `Button` (variants secondary, primary, outline, ghost, danger; sizes sm, md, lg; props `loading`, `icon`, `fullWidth`), `IconButton`, `Badge` (tones green, blue, amber, gray, red, purple, brand), `Card` (title, header actions, `bodyClassName`), `Field` (label, hint, required, error), `Input`, `Textarea`, `Select`, `Checkbox`, `Radio`, `Toggle`, `SearchInput`, `Tabs` (role tablist, auto-scroll), `Menu` (popover with header and items), `Modal` (role dialog, `aria-modal`, `Esc`), `Drawer` (slide-in sheet), `EmptyState` (icon, title, description, action), `Spinner`, `Skeleton`, `PageLoading`, `ToastProvider` and `useToast`, `Pagination`, `ConfirmDialog`, `Stat`, `PageHeader` (title, description, actions, back label and handler), `SegmentedControl`. **IMPLEMENTED**
- Shared providers: `PermissionsProvider` exposes `can(code)` and `canAny(codes…)` from the permission list; `TaxonomyProvider` exposes categories, statuses, `colorForCategory`, `colorForStatus`, lookups by name, `reload`, and a `showArchived` switch; both re-fetch on `geocorp:authed` and on a successful API call while their data is still empty. `ToastProvider` exposes `notify(message, tone)`.

---
## 4. Workflows, step by step, including cross-feature interaction

Each workflow below is written as an ordered sequence a person or a program can follow. Steps that involve a server call name the call. Cross-feature effects are stated at the end of each workflow under "Reaches".

### 4.1 First-run and sign-in

1. The browser loads the single-page app. Before rendering anything, the root component restores the session: it reads the stored token and organization id from Web Storage; if they are missing it asks IndexedDB (`meta` store, keys `token`, `org`) and then, if still missing, calls `GET /api/v1/auth/me` with no credentials, which succeeds only if the HttpOnly session cookie is still valid. **IMPLEMENTED**
2. If a token is found, the app calls `GET /api/v1/auth/me`. A 401 clears the token, deletes the IndexedDB mirrors and shows the sign-in screen. Any other failure leaves the stored session in place and the app renders with cached data (the 12-second watchdog stops the splash from hanging forever). **IMPLEMENTED**
3. On the sign-in screen the user types credentials or clicks a seeded demo account. Submitting posts to `/auth/login`. **IMPLEMENTED**
4. The server verifies the password, rejects an inactive account with 403 "Account deactivated", issues a JWT and sets an HttpOnly cookie named `geocorp_sid` scoped to `/`. The response body is `{token, user: {id, email, name}, organizations: [{id, name, slug}]}`. **IMPLEMENTED**
5. The client stores the token, the user, the first organization and the permission list; dispatches `geocorp:authed`; navigates to the dashboard. **IMPLEMENTED**
6. Every screen now loads its data with the token, either as an `Authorization: Bearer` header, or, when that header cannot reach the server through a proxy that strips it, as `?token=` on the URL. **IMPLEMENTED**

### 4.2 Switching organization

1. The header organization menu is visible only when `/auth/me` reported more than one membership. **IMPLEMENTED**
2. Selecting another organization stores its id under the storage key `geocorp.org` (and in IndexedDB), then calls `location.reload()`. **IMPLEMENTED**
3. After reload every request carries the new organization id; the taxonomy, forms, companies, datasets, conflicts and settings all re-load for that tenant; nothing from the previous tenant is shown. The audit log, backup list and sync operations are tenant-scoped by the same mechanism. **IMPLEMENTED**

### 4.3 Create a company online

1. From the Companies screen ("Add Company"), the Map ("Add company" or the filter-stack shortcut) or the dashboard ("Add Company" → `/companies?new=1`), the modal opens. **IMPLEMENTED**
2. The user types a name, then a city. From the second character the gazetteer suggests up to eight cities in the pattern "Sofia, BG"; choosing one fills city, country, latitude and longitude. Alternatively the user clicks the embedded picker to place a marker. **IMPLEMENTED**
3. The category is a free-text input; typing an existing category keeps the marker colour consistent because the map colour lookup matches by name. **IMPLEMENTED**
4. Save validates the name and the coordinate ranges, then posts the nine core fields. The server validates again, persists the row at version 1, writes an audit entry `company.create`, and returns the company with its server id. **IMPLEMENTED**
5. The client writes the company into IndexedDB, closes the modal, updates the local list without a full reload, and toasts success. The Companies table, the map marker layer and the dashboard counters all reflect the new record on their next render or reload. **IMPLEMENTED**

### 4.4 Create a company while offline (queued write)

1. With the browser offline, the modal's save posts and the request fails at the transport level. **IMPLEMENTED**
2. The client generates a UUID, builds the local record at version 1, prepends an operation `{id, op_type: "create", entity_type: "company", entity_id, payload, base_version: 0, created_at}` to the IndexedDB `sync_queue`, stores the record, and returns the record plus a "queued" flag. The modal closes and toasts that the change is saved locally and will synchronize. **IMPLEMENTED**
3. The map immediately plots the queued record (it merges IndexedDB companies into the list) and the Synchronization Centre's "Pending local" counter and the header badge increment. **IMPLEMENTED**
4. On reconnection the user presses "Sync now" (header or Sync Centre). The client flushes the queue in insertion order; each push posts `{operations: [...]}` to `/sync/push`; the server applies each operation. A successful create returns the server id and the client replaces the local placeholder. **IMPLEMENTED**
5. If the server rejects an operation because its base version is stale, the operation becomes a conflict instead of being forced through, and the record appears under "Conflicts" with "Keep local" and "Keep server". **IMPLEMENTED**

Deliberate limitation: no timer flushes automatically. Scheduled or reconnect-triggered automatic synchronization is **PLANNED**, and the corresponding settings toggles persist intent only.

### 4.5 Edit a company, including custom form values

1. "Edit" from the Companies table, the map popup or the map details panel opens the same modal in edit mode with the record pre-filled. **IMPLEMENTED**
2. Saving posts `PATCH /companies/<id>` with only the changed core fields. The server bumps the version, updates the record, audits `company.update` and returns the new state. If the city changed, the server re-geocodes when coordinates were not supplied. **IMPLEMENTED**
3. To change custom values, open the record's detail page, choose "Edit responses", edit the rendered form, and save. That path patches only `custom_fields_json`; the server bumps the version and audits the change. **IMPLEMENTED**
4. Every saved response is stored against the form version that was active when the record was created or last linked, so publishing a new version later does not rewrite history. **IMPLEMENTED**

### 4.6 Build and publish a form, then use it on a record

1. Forms screen → "New form" → name prompt → the form is created as a draft with an empty schema, and a `form.create` audit entry is written. **IMPLEMENTED**
2. "Open Form Builder" → pick field types from the library (61 types in 9 categories) or the quick chips on the Forms screen. Each addition persists the whole draft schema immediately. **IMPLEMENTED**
3. Select a field on the canvas and set its display label, internal key, type, required flag, options or formula. Keys must stay stable because stored values are keyed by them. **IMPLEMENTED**
4. "Save Draft" persists name, description and the full section/field model through `PATCH /forms/<id>`. **IMPLEMENTED**
5. "Publish Version" requires at least one field. The server creates an immutable `FormVersion` with the next version number, copies the schema into `FormSection` and `FormField` rows for querying, sets it as the form's active version, and audits `form.publish`. **IMPLEMENTED**
6. Publish later versions the same way; the active version number increases and the earlier version rows are never modified. **IMPLEMENTED**
7. Link a company to the form through the company modal's "Form" select. The detail page then renders the form; "Edit responses" saves values. **IMPLEMENTED**
8. Archive a field with the canvas's archive button. The field is flagged in the draft schema, disappears from entry, and all previously stored values for that key remain in every record. The UI states this explicitly. **IMPLEMENTED**
9. Archive the whole form: the status becomes `archived`; existing records keep rendering the version they were linked to; the form disappears from selection lists unless archived forms are requested. **IMPLEMENTED**

### 4.7 Import a spreadsheet of companies

1. Import/Export screen → choose the source format, choose a file, press "Parse file". The browser posts multipart to `POST /api/v1/import/parse`; the server sniffs and parses the file and returns the headers, up to ten preview rows, the row count, the suggested column mapping and the parsed row objects. **IMPLEMENTED**
2. Map each source column to one of the eight target fields using the per-column select; the server's suggestion is pre-applied so a clean file needs no changes. **IMPLEMENTED**
3. The validation panel lists row-level problems as they will be interpreted (missing names, non-numeric or out-of-range coordinates). The import is still allowed; rows without a name are simply skipped by the server. **IMPLEMENTED**
4. Press "Import N rows". The browser posts `{rows, mapping}` to `POST /api/v1/import/execute`; the server creates each company, skips nameless rows, geocodes rows that have a city but no coordinates through the gazetteer, writes a `company.import` audit entry, and returns `{created, skipped, geocoded}`. **IMPLEMENTED**
5. The client shows the completion panel, dispatches `geocorp:imported` and `geocorp:synced`, so the Companies screen reloads its list and the map rebuilds its markers. **IMPLEMENTED**
6. Custom form fields are not imported; only the nine core fields are. **PLANNED** (documented in 2.5 and 14).

### 4.8 Export records

1. On the Import/Export screen choose the format, category, search text, optional bounding box and whether to include archived records. **IMPLEMENTED**
2. "Export <FORMAT>" calls `GET /api/v1/export` with the scope. The server filters, serialises, audits `export` with the format, count category, query and bbox, and streams the file with an attachment content disposition. Rows come out in database order, not sorted, and the audit verb is the plain `export`, not `company.export`. **IMPLEMENTED**
3. GeoJSON and KML/KMZ include only located records; CSV and XLSX include all matching records with nine fixed columns. **IMPLEMENTED**
4. A malformed bounding box returns 400 with an explanatory detail rather than an empty file. **IMPLEMENTED**

### 4.9 Place a record on the map and share the view

1. Open "Interactive Map". Markers appear for every company with coordinates; unlocated records are listed under the map instead of being silently omitted. **IMPLEMENTED**
2. Search by name or city, or choose a category and a status in the filter stack. The list, the markers and the counter all narrow together. **IMPLEMENTED**
3. Click a marker or a list row: the popup, the details panel and the selected marker state agree. "View Full Details" keeps the panel open while the map stays interactive. **IMPLEMENTED**
4. "Copy" in the Location section puts "lat, lng" on the clipboard for pasting into another tool; "Center on map" recentres at zoom 14. **IMPLEMENTED**
5. To share a view, copy the URL with `?companies=<id>` (single) or a comma-separated list (multiple). Opening it centres the map on the record(s) once, with the panel open. **IMPLEMENTED**
6. Select rows in the Companies table and press "Open on Map" for the same deep link built for you. **IMPLEMENTED**

### 4.10 Work offline with map tiles

1. On Map Data, upload an `.mbtiles` pack. The server stores the file, records its size and marks it active; the pack's metadata endpoint reports its zoom range, bounds and tile count. **IMPLEMENTED**
2. Press "Download for offline". The browser enumerates the tiles between the pack's bounds across its zoom band, capped at 2000, fetches them through the API, and stores each blob in IndexedDB under the key `<datasetId>:<z>/<x>/<y>`; progress is reported and the run can be stopped. **IMPLEMENTED**
3. Switch the map's "Map style" to "Style: offline packs" and select the pack's zoom range as the layer's range. The tile layer reads IndexedDB first and only falls back to the network if a tile is absent. **IMPLEMENTED**
4. With the network blocked, the app shell is served from the service worker cache, company data comes from IndexedDB, and the downloaded tiles render from IndexedDB. **IMPLEMENTED**
5. "Clear cached tiles" removes that pack's tiles; "Clear unused map storage" removes every cached tile. **IMPLEMENTED**

### 4.11 Synchronize and resolve a conflict

1. Offline edits accumulate in the local queue. The Sync Centre shows "Pending local", lists the server operations, and shows open conflicts. **IMPLEMENTED**
2. On reconnection press "Sync now". The client flushes the queue sequentially and stops at the first failure so ordering is preserved. Each operation replays with its recorded base version. **IMPLEMENTED**
3. When the server's current version is ahead of the base version, it records a `ConflictRecord` with the local payload, the server payload and the field-level differences that matter, and reports the operation as `conflict`. The client marks the operation failed and surfaces the conflict. **IMPLEMENTED**
4. In the Conflicts card press "Keep local" to apply the local values over the server record (bumping the version and auditing `company.update`) or "Keep server" to leave the server values and mark the record resolved. **IMPLEMENTED**
5. "Retry failed" re-enqueues failed operations and replays them; the operation log records the new attempt. **IMPLEMENTED**
6. Because the flush is manual, an offline user who never presses a sync control never synchronizes. Automatic triggers are **PLANNED**.

### 4.12 Back up and restore

1. Backup screen → "Download Full Backup" (or the equivalent server call). The server writes a ZIP containing `manifest.json`, the SQLite database file, every uploaded attachment and every map data file for the organization, with the SHA-256 of the database recorded in the manifest. **IMPLEMENTED**
2. The archive appears in "Backup history" with its size and creation time. "Verify" re-opens the archive, integrity-tests its members and re-reads the manifest, then reports "<name>: archive intact, manifest present." It does not recompute the database checksum; the stored checksum is returned for comparison. **PARTIAL**
3. "Download" streams the archive to the browser. **IMPLEMENTED**
4. "Restore" or "Restore Backup" uploads a ZIP; the server validates that it is a readable ZIP with a parseable manifest, audits `backup.restore` and answers with the restore result. **PARTIAL** — the database is not replaced and no restore worker exists. The screen announces "Restored from …" even though data is unchanged; a reader must not rely on this as a real restore.
5. Rolling back by hand, for operators, is documented in section 13.5: stop the API, copy the database file out of the archive back into place, restart.

### 4.13 Administer users and roles

1. Users screen → "Add User" → email, name, temporary password and role. The server creates the user if the email is new (409 "User already exists" if not), adds the membership, and audits `organization.user.create`. **IMPLEMENTED**
2. Create a custom role in "Create Role": name, description, tick permissions grouped by area, save. The role is stored with its permission array and audited. **IMPLEMENTED**
3. Change a member's role inline in the Members table; deactivate or remove a member through the same row actions. A role that is still assigned cannot be deleted (409 naming the member count); duplicate it instead to start from a working template. **IMPLEMENTED**
4. The new permissions take effect on the member's next `/auth/me` refresh — a page reload — because the client caches the permission list. **IMPLEMENTED**
5. A user with reduced permissions sees menus and buttons disappear and receives 403 from the API for anything they attempt directly. **IMPLEMENTED**

### 4.14 Configure the organization

1. Settings → edit fields. Nothing is applied until "Save Settings" is pressed. **IMPLEMENTED**
2. Saving sends the whole settings object; the server merges top-level keys into `organizations.settings_json`, keeps unknown keys, and audits `settings.update` with the changed key list. **IMPLEMENTED**
3. Only the taxonomy tabs (categories, statuses, markers) change behaviour immediately, because they write taxonomy records. Other keys are stored intent; no screen reads them. **PARTIAL**

### 4.15 Cross-feature interactions in one table

- Company saved → audit row; version bumped; IndexedDB updated; map markers and list rebuilt; dashboard counters change on next load; detail page shows new values. **IMPLEMENTED**
- Category renamed → every company's category string rewritten in the same transaction; marker colours change wherever the name is now matched; select lists re-render from the taxonomy provider. **IMPLEMENTED**
- Category archived → removed from pickers; existing records keep the name; colour lookup still resolves because the archived row is retained. **IMPLEMENTED**
- Form published → active version incremented; new records linked to the form store values against the new version; older records keep their version and still render. **IMPLEMENTED**
- Field archived → value entry stops; stored values persist; the detail page states that the values are preserved. **IMPLEMENTED**
- Import executed → `geocorp:imported` and `geocorp:synced` events cause the Companies screen and the map to reload. **IMPLEMENTED**
- Sync push succeeds → `geocorp:synced` event; dashboard, companies, map and sync screens refresh. **IMPLEMENTED**
- Login or logout → `geocorp:authed` or `geocorp:logout`; providers clear or reload, and the shell mounts or unmounts. **IMPLEMENTED**
- Organization switched → full reload; every screen re-reads with the new tenant id. **IMPLEMENTED**
- Backup created → audit `backup.create`; the archive appears in the history table with size and time. **IMPLEMENTED**
- Attachment uploaded → file stored under `storage/uploads/<org>/<uuid>_<name>`; the company payload's attachment list grows; the map panel gallery shows the thumbnail. **IMPLEMENTED**

---
## 5. Roles, permissions, authentication and authorization

### 5.1 Identity model

- A **user** is a person row in `users`: unique email (lowercased on write), display name, password hash, active flag, timestamps. Users are global, not per organization. **IMPLEMENTED**
- A **membership** row in `organization_members` joins a user to an organization with exactly one role. A user may be a member of many organizations with a different role in each; the organization switcher exists for that case. **IMPLEMENTED**
- A **role** belongs to one organization and holds an array of permission codes. Roles are per tenant, so two organizations can each have an "Organization Administrator" with different codes. **IMPLEMENTED**
- A **permission** row in the global `permissions` table holds the 34 codes and a human description generated from the code ("Companies View"). The `Permission` table is seeded once and is not tenant-scoped; enforcement reads the role array, not this table. **IMPLEMENTED**

### 5.2 Authentication

Mechanism: a username-and-password login issues a JSON Web Token signed with HS256 using the `JWT_SECRET` setting. **IMPLEMENTED**

Claims in the token: exactly three — `sub` (user id), `org` (the organization id of the membership used at login, or null when the user has no membership), `exp` (now plus `JWT_EXPIRE_MINUTES`, default 720 minutes, i.e. twelve hours) and `iat` (issued-at). The email and name are not in the token; the server loads the user row from `sub` on each request. There is no `jti`, no refresh token and no revocation list; logout clears the cookie but cannot invalidate an already-issued bearer token before its expiry. This is a documented limitation in 14.

Credential verification:

- The password hash is `bcrypt` over the SHA-256 digest of the password, cost 12. The SHA-256 pre-hash exists because bcrypt silently truncates inputs beyond 72 bytes and because the available bcrypt 5 build refuses longer inputs; pre-hashing makes every password the same fixed length. **IMPLEMENTED**
- An inactive user is rejected with 403 "Account deactivated" even when the password matches. **IMPLEMENTED**
- An unknown email and a wrong password both answer 401 "Invalid email or password" so the response does not reveal which addresses exist. **IMPLEMENTED**

Token acceptance chain, evaluated in this order on every protected request: **IMPLEMENTED**

1. The `Authorization` header, when it begins with the word Bearer followed by a space; the remainder is the token.
2. The `X-Auth-Token` header.
3. The `token` query parameter.
4. The `geocorp_sid` cookie, which the server itself sets at login.

The query-parameter and cookie fallbacks exist because some hosting proxies strip the `Authorization` header and cookies; the header path is tried first and is never removed. A request that presents no usable token is answered with 401 "Authentication required". An expired or malformed token is answered with 401 "Invalid or expired token". A token whose subject no longer exists or is deactivated is answered with 401 "User not found or inactive".

Session cookie: named `geocorp_sid`, `HttpOnly`, `SameSite=Lax`, `Path=/`, lifetime equal to the token lifetime, `Secure` not set in development. It is refreshed by `GET /auth/me`, so an active tab keeps its session alive. **IMPLEMENTED**

Login response shape: an object with `token` (the JWT string), `user` (id, email, name) and `organizations` (an array of `{id, name, slug}` for every membership). There is no `access_token` field and no token-type field; the field is named `token`. **IMPLEMENTED**

### 5.3 Organization resolution and membership enforcement

After the token is validated, the organization is resolved in this order and the first available value wins: the `X-Organization-Id` header, the `org` query parameter, the `organization_id` query parameter, the `org` claim in the token. **IMPLEMENTED**

- If nothing resolves, the request fails with 400 "X-Organization-Id header required" (the message keeps the header name even when a query parameter was the intended mechanism).
- If the user has no membership in that organization, the request fails with 403 "Not a member of this organization". An organization id that does not exist is indistinguishable from one the caller is not in: the membership check fails first and answers 403, so tenant existence is not disclosed. A role in organization A grants nothing in organization B, and a token minted while organization A was active is not evidence of membership in B.
- The caller's role for the organization is then loaded and its permission array becomes the caller's effective permission set for that request.

Every business query filters by `organization_id`, so an id belonging to another tenant yields an empty result rather than a leak. Cross-tenant object ids are further rejected by explicit owner checks in handlers that read by primary key. **IMPLEMENTED**

### 5.4 The 34 permission codes and where each is enforced

Companies: **IMPLEMENTED**

- `companies.view` — required by `GET /companies`, `GET /companies/{id}`, and (in the user interface) all company list, detail, map and archive screens.
- `companies.create` — `POST /companies`.
- `companies.edit` — `PATCH /companies/{id}`.
- `companies.archive` — `DELETE /companies/{id}` (soft archive), `POST /companies/{id}/restore`, `POST /companies/bulk-archive`, `POST /companies/bulk-restore`.
- `companies.delete` — `POST /companies/{id}/permanent-delete`, `POST /companies/bulk-delete`.

Forms and fields: **IMPLEMENTED**

- `forms.view` — `GET /forms`, `GET /forms/{id}`, `GET /forms/{id}/versions`.
- `forms.create` — `POST /forms`.
- `forms.edit` — `PATCH /forms/{id}`, `POST /forms/{id}/duplicate`.
- `forms.publish` — `POST /forms/{id}/publish`.
- `forms.delete` — `POST /forms/{id}/archive`. Field edits are gated by `forms.edit` (draft schema patches), and the single field-archive endpoint `POST /forms/{id}/fields/{field_key}/archive` is gated by `fields.archive` — the only one of the four `fields.*` codes that a route actually reads. `fields.create`, `fields.edit` and `fields.remove` are labels only.

Map: **IMPLEMENTED**

- `maps.manage` — `GET /map-datasets`, `PATCH /map-datasets/{id}`, `DELETE /map-datasets/{id}` (deletion is gated by this code even though `maps.delete` exists as a label), `GET /mbtiles/{id}/meta` and `POST /map-datasets/{id}/geojson`.
- `maps.import` — `POST /map-datasets` (create a dataset record) and `POST /mbtiles/upload` (the MBTiles upload; note the path is not nested under a dataset id, because the dataset is created by the upload).
- `maps.download` and `maps.delete` — present in the permission list and in the role editor, but no route reads them. Listed-but-unenforced, recorded in 14.

Data: **IMPLEMENTED**

- `data.import` — `POST /import/upload` (the parse-and-preview step) and `POST /import/execute`. The former is named `upload` on the wire, not `parse`.
- `data.export` — `GET /export`.

Synchronization: **IMPLEMENTED**

- `sync.manage` — `POST /sync/push`, `POST /sync/conflicts/{id}/resolve`, `POST /sync/retry`. The screen's buttons check `settings.sync.manage`, so a role holding only `sync.manage` can call the API but not see the controls.

Settings and administration: **IMPLEMENTED**

- `settings.view` — `GET /settings`, `GET /notifications`, `POST /notifications/read-all`. Saved filters use company permissions instead: reading them needs `companies.view`; creating and deleting them need `companies.edit`.
- `settings.organization.manage` — `PUT /settings`, `GET /organizations` (the admin list of every tenant), `POST /organizations`, `PATCH /organizations/{id}`, `DELETE /organizations/{id}`.
- `settings.users.manage` — `GET /organizations/users`, `POST /organizations/users`, `PATCH /organizations/users/{id}`, `DELETE /organizations/users/{id}`.
- `settings.roles.manage` — `GET /organizations/roles`, `POST /organizations/roles`, `PATCH /organizations/roles/{id}`, `DELETE /organizations/roles/{id}`, `POST /organizations/roles/{id}/duplicate`.
- `settings.categories.manage` — every category write endpoint (create, patch, archive, reorder, delete).
- `settings.statuses.manage` — every status write endpoint.
- `settings.backup.manage` — `GET /backup` (list), `GET /backup/download`, `GET /backup/verify`.
- `backup.create` — `POST /backup` (create an archive). The screen's "Download Full Backup" button checks it. Note that the button creates a new archive rather than downloading an existing one; the per-row "Download" action is the one that streams an archive and it needs `settings.backup.manage`.
- `backup.restore` — `POST /backup/restore`.
- `settings.audit.view` — no route reads it; it exists so roles can be given the audit screen's visibility, and the sidebar item checks it. The audit endpoint itself requires `audit.view`.
- `audit.view` — `GET /audit`.
- `settings.map.manage` — no route reads it. Listed-but-unenforced.
- `settings.sync.manage` — no route reads it; the sync routes (`POST /sync/push`, `POST /sync/retry`, `POST /sync/conflicts/{id}/resolve`) check `sync.manage`. Listed-but-unenforced on the server and used only by the client to decide whether to show the sync controls; a role with `sync.manage` but not `settings.sync.manage` can synchronize from the API but sees no button.

Notifications require `settings.view`, so a Viewer cannot open the notifications screen or mark them read; saved filters require company permissions, so a Viewer can read them but not create or delete them. `GET /settings` requires `settings.view`, so a Viewer (which lacks it) cannot open the Settings screen either. **IMPLEMENTED**

Summary of unenforced-but-listed codes: `settings.map.manage`, `settings.sync.manage`, `settings.audit.view`, `fields.create`, `fields.edit`, `fields.remove`, `maps.download`, `maps.delete`. Eight of the 34 codes appear in the role editor and change nothing on the server; the effective gate for those areas is the related plural permission (`forms.edit`, `forms.delete`, `maps.manage`, `sync.manage`, `audit.view`). `fields.archive` is the exception among the field codes: the field-archive endpoint reads it. **PARTIAL**

### 5.5 Seeded roles

Four roles are seeded into every organization, including organizations created later through the API. **IMPLEMENTED**

- **Organization Administrator** — all 34 codes.
- **Form Manager** — 9 codes: `forms.view`, `forms.create`, `forms.edit`, `forms.publish`, `fields.create`, `fields.edit`, `fields.archive`, `companies.view`, `audit.view`. Note that this role can publish forms but cannot create companies or import data.
- **Company Editor** — 7 codes: `forms.view`, `companies.view`, `companies.create`, `companies.edit`, `companies.archive`, `data.import`, `data.export`.
- **Viewer** — 2 codes: `forms.view`, `companies.view`.

Consequence worth stating plainly: a Viewer cannot open Settings, cannot see Map Data, Sync Centre, Users, Backup or Audit in the sidebar, and cannot see the "Save Filter", "Export" or bulk actions; the API refuses those calls as well.

The seeder re-synchronises the three non-administrator roles with their code defaults on every start, so a manual edit to those roles in the database is overwritten at the next boot. Custom roles created through the API are untouched. **IMPLEMENTED**

### 5.6 Seeded users

Three users exist in the GeoCorp organization, and one in the Metro organization, all with the password pattern `<first word of the role in lowercase>123`. **IMPLEMENTED**

- `admin@geocorp.io` / `admin123` — "Org Admin", role Organization Administrator.
- `editor@geocorp.io` / `editor123` — "Editor", role Company Editor.
- `viewer@geocorp.io` / `viewer123` — "Viewer", role Viewer.
- `admin@metro.bg` / `metro123` — the Metro organization's administrator; a member of Metro only, used to prove tenant isolation.

The sign-in screen renders the three GeoCorp demo accounts as one-click fillers. The Metro account is not listed on the screen and must be typed.

### 5.7 Client-side authorization

- `/auth/me` returns the active organization's permission array. The client stores it in Web Storage and IndexedDB and exposes `can(code)` through `PermissionsProvider`. **IMPLEMENTED**
- `can` hides navigation items, buttons and bulk actions. Hiding is cosmetic; every hidden action is also refused by the API. **IMPLEMENTED**
- The permission list is not re-fetched per navigation; it refreshes when the app boots, when `geocorp:authed` fires, or after a page reload. A role change mid-session therefore shows in the interface after a refresh. **IMPLEMENTED**
- Route protection: there is no per-route guard component. A URL typed directly for a screen the user cannot use renders the screen shell, whose data calls fail with 403 and whose controls are hidden by `can`. The effect is a screen with an error banner rather than a redirect. This is a deliberate simplification and is recorded in 14.

### 5.8 Password and account lifecycle operations

- Create user: administrator supplies email, name, password and role. **IMPLEMENTED**
- Edit user: name, role and active flag through `PATCH /organizations/users/{id}`; a deactivated user cannot sign in. **IMPLEMENTED**
- Remove user from organization: `DELETE /organizations/users/{id}` removes the membership row; the user account and any other memberships persist. **IMPLEMENTED**
- Change own password: **PLANNED** — no endpoint and no screen.
- Forgot password / reset by email: **UNAVAILABLE** — no mail transport.
- Multi-factor authentication: **PLANNED**.
- API keys or service accounts: **UNAVAILABLE**.

---
## 6. Business logic, validations, calculations and automated operations

### 6.1 Validation rules — server side

Company write validation (`CompanyCreate` and `CompanyUpdate` schemas, and the explicit range checks in the router): **IMPLEMENTED**

- `name` is required on create and must be a non-empty string; a missing name returns 422 from Pydantic with the field location.
- `latitude`, when provided, must satisfy −90 ≤ latitude ≤ 90, otherwise 422 with the detail "Latitude must be between -90 and 90".
- `longitude`, when provided, must satisfy −180 ≤ longitude ≤ 180, otherwise 422 with the detail "Longitude must be between -180 and 180".
- `email`, when provided and non-empty, must contain the "@" character, otherwise 422 with the detail "Email address is not valid".
- `form_id` is **not** validated: it is stored as supplied, whether or not any form has that identifier and whether or not it belongs to the tenant. A company can therefore point at a form that does not exist, and the company form on the detail screen then renders nothing. This is a defect, recorded in 14.
- `establishment_date`, when provided, must be an ISO date; Pydantic coerces a string and rejects an impossible date.
- Unknown fields in the payload are ignored, not rejected, because the schema does not set `extra="forbid"`.
- Fields that are present and null clear the stored value; fields that are absent are untouched (the router applies only `model_dump(exclude_unset=True)`).

Organization validation: **IMPLEMENTED**

- `name` required and non-empty.
- `slug` optional; when absent it is derived by lowercasing the name and replacing each space with a hyphen; when the derived or supplied slug already exists the request fails with 409 "Organization slug already in use".
- Deleting an organization that still holds companies or forms fails with 409 "Organization still holds N companies and M forms. …" and the organization is left untouched; an empty organization is hard-deleted. There is no soft-deactivation path in the current handler: the endpoint either refuses or deletes.

Role validation: **IMPLEMENTED**

- `name` required; permissions must be a list of strings (unknown codes are accepted and stored; they simply never match a route).
- Deleting a role that is assigned to at least one member fails with 409 "Role is assigned to N member(s). Reassign them first."

User validation: **IMPLEMENTED**

- Email required, lowercased and checked for uniqueness across all users; 409 "User already exists".
- Password required on create, hashed with the scheme in 5.2.
- `role_id`, when supplied, must reference an existing role; the handler checks existence by id only.

Taxonomy validation: **IMPLEMENTED**

- Category and status names are required and trimmed.
- Deleting a category or status still referenced by at least one company fails with 409 and names the count ("Category is in use by N company record(s)…").
- Colour values are accepted as any string; the UI restricts them to the twelve-swatch palette.
- Reordering requires the full list of ids of that organization's items; ids not in the organization are ignored.

Form validation: **IMPLEMENTED**

- A form name is required on create.
- Publishing does not itself check that the draft contains fields: the server publishes whatever the draft holds, including an empty one, producing a version with no sections. The client prevents this by disabling "Publish Version" when the field count is zero. A form with a linked company must therefore be designed before it is published; a direct API caller can publish an empty draft.
- Field archiving requires `field_key` in the body; the key must exist in the draft schema, otherwise 404 "Field not found"; a repeat archive is a no-op that reports success idempotently. The optional `reason` is accepted by the schema and then discarded — it is not written to the field. A missing `field_key` returns 422 from Pydantic before the handler runs.
- Field keys are not enforced to be unique by the server; the client generates timestamp-based keys, and duplicate keys would make the second field shadow the first when values are read. Documented as a limitation in 14.

Import validation: **IMPLEMENTED**

- An empty upload returns 400 "Empty file".
- A file larger than 25 MB is rejected with 413 "File exceeds 25 MB limit".
- An unsupported extension or unparseable content returns 400 "Unsupported format: <format>".
- A file that parses but yields no data rows returns 422 "No data rows found in file".
- On execute, a row without a name is counted as skipped, never as failed.

Export validation: **IMPLEMENTED**

- `bbox` must contain four comma-separated numbers; a malformed value returns 400 "bbox must be minLng,minLat,maxLng,maxLat". The four numbers are applied as minimum longitude, minimum latitude, maximum longitude, maximum latitude.
- `format` must be one of the six; anything else returns 400 "Unsupported format: <format>".

### 6.2 Validation rules — client side

Company modal: **IMPLEMENTED**

- A blank name blocks submission with "Name is required".
- A latitude or longitude outside range, or a non-numeric value, blocks submission with an inline error naming the coordinate.
- An empty coordinate input is allowed and means "no location".

Dynamic form entry (`validateFieldValue`): **IMPLEMENTED**

- A value counts as blank when it is `undefined`, `null`, an empty string, or an empty array.
- A blank value on a required field yields "This field is required"; a blank value on an optional field passes.
- Type-specific rules, applied only to non-blank values:
  - `email` — must match `^[^\s@]+@[^\s@]+\.[^\s@]+$`, otherwise "Enter a valid email address".
  - `url` — must match `^https?://.+` case-insensitively, otherwise "Enter a full URL starting with http:// or https://".
  - `integer` — `Number.isInteger(Number(value))`, otherwise "Must be a whole number".
  - `decimal` and `duration` — must match `^-?\d+(\.\d+)?$`, otherwise "Must be a number".
  - `latitude` — must be within −90…90, otherwise "Latitude must be between -90 and 90".
  - `longitude` — must be within −180…180, otherwise "Longitude must be between -180 and 180".
  - Every other type has no rule beyond the required check.
- Archived fields are skipped entirely during validation, so archiving a required field does not block saving.
- Validation messages render under the control with the red error style and an `aria-describedby` link; the form does not block the save of the company record, it reports per field.

Import wizard row checks: **IMPLEMENTED**

- A blank name yields "Required field is empty".
- A latitude or longitude that is not parseable as a number yields "Not a number".
- A latitude outside range yields "Latitude must be between -90 and 90"; a longitude outside range yields "Longitude must be between -180 and 180".
- Issues are counted and the first four are listed with the row number, the field and the offending value.

### 6.3 Geocoding

Source: a built-in gazetteer of 73 cities compiled into `app/gazetteer.py`, each entry carrying a name, a country code and a latitude and longitude. **IMPLEMENTED**

Lookup function `lookup(city, country)`:

1. An empty or missing city returns None.
2. The city is trimmed and lowercased and looked up as an exact key in the table; there is no fuzzy or substring matching.
3. When that fails and the string contains a comma, the part before the first comma is trimmed, lowercased and looked up, so "Sofia, Bulgaria" resolves through the key "sofia".
4. Another failure returns None.
5. The `country` argument is accepted but has no effect: the function has an empty-mismatch branch that returns the same coordinates it would have returned anyway, so a wrong country is never a reason to refuse a hit. Country therefore plays no part in geocoding; it is only a stored display field.

Automatic geocoding on write: **IMPLEMENTED**

- On create, when a city is supplied and neither latitude nor longitude is supplied, the server looks the city up and, on a hit, stores its coordinates.
- On patch, when the city has changed and the payload does not supply coordinates, the server re-geocodes; an explicit coordinate in the payload always wins.
- A gazetteer miss leaves the coordinates null; the record then appears in the map's "without coordinates" list.

Search API for the client: `GET /api/v1/geo/cities?q=<text>` returns up to eight matches ordered so that prefix matches come before substring matches (alphabetically within each group), each as `{city, country, latitude, longitude}`; a `limit` parameter is accepted but ignored. This endpoint exists, but the browser does not call it: the company modal's city autocomplete runs entirely against the client's own embedded copy of the same 73-city table (`src/gazetteer.ts`), which is why suggestions work offline and appear from the second character typed. The endpoint is therefore for API consumers only. **IMPLEMENTED**

Not geocoded: addresses and postal codes. Geocoding an address string is **PLANNED**; using an external provider is documented as a follow-up in 14.

### 6.4 Record versioning

- Every company has an integer `version` starting at 1. **IMPLEMENTED**
- `PATCH /companies/{id}` increments the version by one on every successful change, including changes that only touch custom fields. **IMPLEMENTED**
- The version is the concurrency token used by synchronization. A push whose `base_version` is lower than the current version is a conflict; when it equals the current version, the server applies the change and increments.
- A `record_versions` row is written for every synchronized change: entity type, entity id, version, device label and timestamp. **IMPLEMENTED**
- The dashboard's "Recently updated" list orders by version descending, so it doubles as an activity feed.

### 6.5 Formula fields

The evaluator is a hand-written tokenizer plus a recursive-descent parser (`evaluateFormula` in `src/fieldTypes.ts`). It is used to compute the displayed value of a `formula` field from the values of other fields in the same form. **IMPLEMENTED**

Grammar, lowest to highest precedence:

1. Addition and subtraction, left-associative.
2. Multiplication, division and modulo, left-associative. Division or modulo by zero throws and yields a null result.
3. Exponentiation, right-associative (`2^3^2` is `2^(3^2)`).
4. Unary minus.
5. Atoms: a numeric literal, a parenthesised expression, a function call, a constant, or a field reference.

Field references are written in braces: `{employees}`. A reference resolves to the numeric value of the named field when the stored value is a number, or to the number parsed out of its string form; if the field is missing or non-numeric the whole formula yields null. Braced references may contain any characters except a closing brace.

Functions: `round(x)` or `round(x, digits)` (digits default zero, implemented as scaling by ten to the power of digits, rounding and dividing back), `min(a, b, …)`, `max(a, b, …)`, `abs(x)` and `sum(a, b, …)`. Constants: `pi` and `e`, case-insensitive.

Operators: `+ − * / % ^`. Whitespace is ignored. Any other character, an unknown function, an unclosed brace, a trailing token or a division by zero makes the whole expression evaluate to null, and the field renders as an em dash. There is no `eval`, no `Function` constructor and no access to the host environment, so a malicious schema cannot execute code. **IMPLEMENTED**

Rendering: in read-only mode the computed number is shown as a string; in entry mode the value is computed on each render from the current values and shown as a disabled-looking output. Formula results are not stored in `custom_fields_json` unless the user also saves them; they are derived. **PARTIAL** — derived only, not persisted.

### 6.6 Custom field values, formatting and storage

Storage: `companies.custom_fields_json` is a JSON object mapping field key to value. Values are stored exactly as the control produced them: strings for text-like fields, numbers for numeric fields, booleans for checkboxes and toggles, arrays for multi-value fields, and objects for coordinates and map-picker fields. **IMPLEMENTED**

Read-only formatting: **IMPLEMENTED**

- Blank values render as an em dash.
- Arrays render as their items joined with ", "; an empty array renders as an em dash.
- `currency` renders as the number without grouping and with a two-decimal maximum, followed by a space and "EUR", because the demo organization's currency is the euro; grouping is deliberately disabled so the number stays copyable.
- `percentage` renders as "<value>%".
- `rating` renders as "<value> / 5" using the field's stored maximum when present, and the builder's "Maximum" property controls the input's range.
- `coordinates` and `mappicker` render as "<latitude>, <longitude>", using "?" for a missing part.
- `relationship` and `reference` render as the referenced object's name, else its id, else an em dash.
- Booleans render as "Yes" or "No".
- Anything else renders as its string form, or as compact JSON when it is an object.

Field option resolution: options come from `config.options` and may be plain strings or `{label, value}` objects; both forms resolve to a label and a value pair, so schemas authored by hand and schemas authored by the builder behave the same. **IMPLEMENTED**

### 6.7 Category colour resolution and marker appearance

The colour of a company marker is resolved with this priority: **IMPLEMENTED**

1. The taxonomy category whose name matches the company's category string, case-insensitively; its stored colour is used.
2. When no taxonomy match exists, a fixed palette lookup by category name, so legacy free-text categories still get stable colours.
3. Otherwise the neutral slate `#475569`.

Cluster bubbles take the colour of the most frequent category among their children, falling back to the same neutral. Status chips take the status colour, defaulting to the "Active" colour `#16a34a`.

Initials: a single-word name uses its first two letters; a multi-word name uses the first letter of the first two words; the result is upper-cased. A name that is blank yields "?".

### 6.8 Search, filtering and sorting rules

Companies screen: **IMPLEMENTED**

- The search term is lower-cased and matches when the company's name, city, category or contact person contains it as a substring.
- The category and status filters are exact name matches; a company without a status is treated as "Active" for filtering purposes.
- "Show archived" includes archived rows; without it they are excluded.
- Sorting is by name (locale-aware), by city (locale-aware, empty last by the locale comparison), or by version (numeric descending). The default is name ascending.
- Pagination is fixed at 20 rows per page; the page resets to one whenever a filter changes.

Map: **IMPLEMENTED**

- The map search matches name, city or address as a substring, case-insensitively.
- Category and status filters are exact; "All categories" and "All statuses" disable the corresponding filter.
- The visible set is the intersection of all active filters, and every counter on the screen ("located", the list title, the marker button) is computed from that same set.

Server-side list: `GET /companies` accepts exactly one query parameter, `include_archived`; it has no `category`, `status`, `q` or `limit`, and answers 200 with the whole tenant list regardless of what else is sent (verified: `?category=Fintech`, `?q=SAP` and `?limit=3` each returned all 49 rows). Every filter described above therefore runs in the browser. The only endpoint with server-side filtering is the CSV/XLSX/JSON/GeoJSON exporter, `GET /export`, which accepts `format`, `category`, `q` and `bbox`.

### 6.9 Import parsing rules in detail

Format detection: the file's extension decides first; when the extension is unhelpful, the first bytes are sniffed (a ZIP magic number with an `.xlsx` extension is a spreadsheet; a KML or XML declaration selects KML; a leading bracket selects JSON). **IMPLEMENTED**

CSV: decoded as UTF-8 with the byte-order mark stripped first, falling back to Latin-1 when UTF-8 decoding fails; the delimiter is detected among comma, semicolon and tab by counting occurrences in the first line; the first row is the header. **IMPLEMENTED**

XLSX: read with `openpyxl` in read-only mode, using the first worksheet; the first row is the header; cells are converted to strings, numbers or dates as stored. **IMPLEMENTED**

JSON: accepted as a top-level array, or as an object with any of the keys `companies`, `rows`, `data`, `records` or `items` holding the array; each element must be an object; nested values are kept as their JSON text when a scalar is required. **IMPLEMENTED**

GeoJSON: features are read from a `FeatureCollection`; each feature's `properties` become the row and a `Point` geometry supplies longitude and latitude. Non-point geometry is ignored for the coordinate columns; the properties are still imported. **IMPLEMENTED**

KML: every `Placemark` becomes a row; name and description come from the corresponding tags; a `Point` element's `coordinates` text (longitude, latitude, altitude) supplies the coordinates. **IMPLEMENTED**

KMZ: the archive is opened and the first entry whose name ends in `.kml` is parsed as KML. **IMPLEMENTED**

Header aliasing for the suggested mapping, first match wins, case-insensitive, spaces and underscores normalised: **IMPLEMENTED**

- Name: `name`, `company`, `company_name`, `title`, `business_name`.
- Category: `category`, `type`, `industry`, `sector`.
- Description: `description`, `notes`, `details`, `about`.
- Address: `address`, `street`, `street_address`.
- City: `city`, `town`, `municipality`.
- Country: `country`, `nation`, `country_code`.
- Latitude: `latitude`, `lat`, `y`.
- Longitude: `longitude`, `lon`, `lng`, `long`, `x`.

A column with no alias match stays unmapped and the user can map it manually. Coordinates supplied as text are parsed as numbers; a value that fails to parse leaves the coordinate empty and the row is geocoded from the city when possible. **IMPLEMENTED**

Import execution rules: **IMPLEMENTED**

- Rows are processed in file order.
- A row with a blank or missing name is skipped and counted.
- A row with coordinates is stored with them; a row without coordinates but with a city is geocoded through the gazetteer and counted as geocoded when that succeeds.
- Category and status strings are stored as given; there is no automatic creation of taxonomy entries from import, so an unseen category appears as an unmapped free-text category with the fallback colour.
- One audit row `company.import` is written with the created, skipped and geocoded counts.

Export rules: **IMPLEMENTED**

- Rows are filtered by category, search text (name, city or address), archived inclusion, bounding box (companies whose coordinates fall inside, inclusive of the edges) and an explicit id list when supplied.
- The default order is name ascending.
- CSV is UTF-8 with a header row and comma separation, quoting fields that contain a comma, quote or newline.
- XLSX is a single sheet named "Companies" with a bold header row and frozen top row.
- JSON is an array of objects with the same nine keys.
- GeoJSON is a `FeatureCollection` of `Feature` objects with a `Point` geometry in [longitude, latitude] order and the same nine attributes as properties; unlocated records are excluded.
- KML places one `Placemark` per located record with a `Point` in "longitude,latitude,0" form; KMZ is the KML document compressed into a ZIP with `doc.kml` as its only entry.
- The column order is always: id, name, category, description, address, city, country, latitude, longitude.
- Every export writes an audit row whose action verb is `export` (not `company.export`) with `{format, count, category, q, bbox}`.

### 6.10 Synchronization logic

Queue entry shape: `{id (UUID), op_type ("create" | "update"), entity_type ("company"), entity_id (server id or client UUID), payload (object), base_version (integer), created_at (ISO 8601), status ("pending" | "syncing" | "failed" | "done")}`. **IMPLEMENTED**

Flush algorithm: **IMPLEMENTED**

1. Read the queue in insertion order.
2. Take operations whose status is `pending` or `failed`.
3. Send them in one call to `POST /sync/push` with `{operations: [...]}`.
4. For each result, mark `done` on success and `conflict` or `failed` on the corresponding failure; the client stops scheduling further work at the first failure so later operations on the same entity cannot jump ahead of an unresolved one.
5. Emit `geocorp:synced` when the flush completes.

Server apply algorithm: **IMPLEMENTED**

1. For each operation, if an operation with the same id has already been processed, skip it and report `duplicate` — this makes a retried push idempotent.
2. Record the operation in `sync_operations` with its payload and base version, initially with status `pending`, and advance it to `applied`, `conflict` or `failed` before the transaction commits.
3. For `create`: insert the company from the payload with the organization from the request, at version 1, and set the operation to `applied`.
4. For `update`: load the company; if `base_version` is less than the current version, write a `conflict_records` row holding the local payload and the nine server values (one open conflict per company at most), mark the operation `conflict`, and leave the server record untouched. Otherwise apply the payload, increment the version, write a `record_versions` row and mark the operation `applied`.
5. Return an array of per-operation results `{id, status, message?, version?}`.

Resolution: `POST /sync/conflicts/{id}/resolve` with `{resolution: "local" | "server"}`. "local" copies the local payload onto the company, increments the version and audits the change; "server" only marks the conflict resolved. Both set the conflict's status to `resolved` and record the resolution time. **IMPLEMENTED**

Retry: `POST /sync/retry` takes the ids of failed operations, resets them to `pending` and replays them through the same apply algorithm, so a transient failure can be retried without manual re-entry. **IMPLEMENTED**

Pending-state definition used by the interface: an operation counts as pending when its status is `pending` or `syncing`; a failed operation counts separately; a completed one never counts as pending. This distinction is deliberate: the earlier behaviour that counted done operations as pending was corrected because it made the badge never clear. **IMPLEMENTED**

### 6.11 Backup manifests and checksums

The backup writes a ZIP whose entries are: `manifest.json`; `app.db`, the whole database file, written at the archive root whenever a file named `app.db` exists in the working directory; and then every file under the global upload directory and every file under the global map-data directory, each stored at a path relative to that directory. Two consequences worth stating plainly: the whole database is included, not just the requesting organization's rows, and the storage entries cover every tenant's attachments and maps, because both directories are walked from their roots. An archive therefore over-includes, and its download and restore permissions should be treated as tenant-wide data access. **IMPLEMENTED with over-inclusion**

Manifest fields, exactly five plus the checksum: `organization_id`, `created_at` (UTC ISO 8601), `format` (the literal `geocorp-backup-1`), `tables` (the sorted list of table names read from the live database) and `checksum` (the SHA-256 hex digest of `app.db` as it stood when the archive was written, or an empty string when the file was not found). There are no per-entity counts and no application version in the manifest. **IMPLEMENTED**

Verification re-opens the ZIP, runs a full integrity test over its members, and requires `manifest.json` to parse. It does **not** recompute the database checksum or compare it to the manifest; it returns the stored checksum alongside the manifest so a caller can compare it if it has the file. A corrupt archive raises 422 "Backup archive is corrupt"; an unreadable or manifest-less one raises 422 "Backup is not readable: <reason>". Verification never modifies the archive. **PARTIAL** — readable and manifest-checked, but not checksum-verified.

Restore validation: the upload must be a readable ZIP; an unreadable archive returns 422 "Backup is not readable: <reason>" and a corrupt one returns 422 "Backup archive is corrupt". On success the handler writes an audit row `backup.restore` and returns `{restored: true, manifest: <parsed manifest>, note: "Archive verified. Database replacement requires the restore worker."}`. **PARTIAL** — validation and audit only, no replacement.

### 6.12 Notification and saved-filter logic

`notify(...)` in `app/routers/settings.py` builds a notification row with a kind, a title, a body and a read flag. It is defined but never called, so `notifications` is always empty at present. **PARTIAL**

The two notification handlers disagree about ownership. The list handler filters by organization only and ignores `user_id`, so anything written by `notify` for one user would be shown to every member of the tenant; the mark-all-read handler filters by organization and by the calling user, so it can only clear rows the caller can claim but which the list shows to everyone. This is dormant while nothing produces notifications, and it is recorded in 14.

Saved filters: `POST /saved-filters` stores `{name, screen, filters, created_by}` in the row's `filters_json` column (the request key is `filters`, the column is `filters_json`, and the list endpoint unwraps it back to `filters`); `GET /saved-filters` returns the tenant filters ordered by name, optionally narrowed by a `screen` query parameter; `DELETE /saved-filters/{id}` removes one after checking organization ownership. Applying a saved filter copies its keys (search, category, status) into the Companies screen state. **IMPLEMENTED**

### 6.13 Automated operations performed by the server on every relevant write

- Version increment on company change. **IMPLEMENTED**
- Gazetteer fill on create and on city change. **IMPLEMENTED**
- Audit row for every mutation, including bulk operations, exports, imports, backup actions, login and organization changes. **IMPLEMENTED**
- Cascade of a category rename onto every company in the tenant. **IMPLEMENTED**
- Role-permission re-synchronisation for the three baseline roles on every application start. **IMPLEMENTED**
- Creation of the storage directories (`storage/uploads`, `storage/backups`, `storage/mapdata`) on every start. **IMPLEMENTED**
- Idempotent seeding of permissions, the GeoCorp organization, its roles, its three demo users and the default taxonomy on every start; seeding never overwrites data that already exists. **IMPLEMENTED**
- `ADDED_COLUMNS` migration: for each column named in the list that is missing from the `companies` table in SQLite, an `ALTER TABLE … ADD COLUMN` is issued at start, so an older database file keeps working without a manual migration step. **IMPLEMENTED**

Automated operations that do NOT happen: scheduled backups, retention pruning of old backups, automatic conflict retries, cache eviction of the tile proxy beyond its on-disk directory, session expiry notifications, and email. All are **PLANNED** or **UNAVAILABLE** as listed in 2.10.

### 6.14 Pagination, ordering and limits

- Companies screen: 20 rows per page, client-side.
- Audit: newest 100 rows, no pagination.
- Sync operations list: the 20 most recent.
- Version history list: the 20 most recent.
- Notifications: all rows for the organization.
- Dashboard recent list: 8 rows.
- Gazetteer search: limit 8 by default, capped by the `limit` parameter.
- Import: 25 MB per file; a preview of 10 rows is returned by the parse endpoint and the wizard previews the first 20 parsed rows.
- Offline tile download: hard cap of 2000 tiles per run.
- Attachment upload: 25 MB per file.
- Tile proxy cache: unbounded on disk, under `GEOCORP_TILE_CACHE` or a default directory inside the storage tree.

---
## 7. Data models, fields, relationships, storage and data flows

### 7.1 Storage model overview

Two storage mechanisms hold all persistent state: a relational database, and a file tree on disk. The browser holds a third, volatile-but-persistent mirror for offline use.

- The relational database. SQLite by default, at `./app.db` relative to the backend working directory; PostgreSQL 15 with PostGIS in production, selected by a `postgresql+psycopg://` DATABASE_URL. Twenty-two tables, all created by `Base.metadata.create_all` at start-up. Column types are portable: `String(n)`, `Text`, `Integer`, `Float`, `Boolean`, `DateTime` and a custom `JSONType` that maps to SQLite JSON, PostgreSQL JSONB and MySQL JSON as appropriate. **IMPLEMENTED**
- The file tree, under the backend working directory: `storage/uploads/<organization_id>/<uuid>_<original name>` for company attachments, `storage/backups/<organization_id>/<name>.zip` for backup archives, `storage/mapdata/<organization_id>/<user_id>_<file name>` for MBTiles packs, and a tile cache directory whose location is the `GEOCORP_TILE_CACHE` environment variable or a default inside the storage tree. **IMPLEMENTED**
- The browser stores: IndexedDB database `geocorp` version 1 with object stores `companies`, `sync_queue`, `meta`, `forms` and `tiles`; Web Storage keys `geocorp.token`, `geocorp.org`, `geocorp.user`, `geocorp.permissions`, `geocorp.theme` and a session mirror cookie; and Cache Storage buckets `geocorp-shell-v1` and `geocorp-tiles-v1` owned by the service worker. **IMPLEMENTED**

Identifier convention: every primary key is a 36-character lower-case UUID string, generated in Python, never by the database. Timestamps are naive UTC `DateTime` values written by `datetime.utcnow()`-style defaults. There are no database-level sequences, triggers or stored procedures.

### 7.2 Table-by-table definition

The twenty-two tables are listed below with every column, its type, its constraints and its purpose. Two of them are created but never written (`company_locations`, `devices`); they are listed last with their status.

**organizations** — the tenant. **IMPLEMENTED**
- `id` String(36) primary key.
- `name` String(200) not null.
- `slug` String(200) unique, not null. Derived from the name when not supplied; used only for display and uniqueness.
- `description` Text, default empty.
- `settings_json` JSON, default `{}`. Holds every key written by the Settings screen (seventeen tabs' worth of fields), merged rather than replaced at the top level.
- `created_at` DateTime.

**users** — global identities. **IMPLEMENTED**
- `id` String(36) primary key.
- `email` String(320), unique, not null, indexed. Stored as supplied by the create endpoint, which lowercases it first; the login lookup is an exact match.
- `name` String(200), default empty.
- `password_hash` String(200), not null. BCrypt of the SHA-256 digest.
- `is_active` Boolean, default true. A false value blocks login.
- `created_at` DateTime.

**roles** — tenant-scoped permission bundles. **IMPLEMENTED**
- `id` String(36) primary key.
- `organization_id` String(36), foreign key to organizations, not null, indexed.
- `name` String(100), not null. Not unique at the database level; the API treats names as free text and allows duplicates.
- `description` Text.
- `permissions_json` JSON array of permission-code strings.

**organization_members** — the join between users and organizations, carrying the role. **IMPLEMENTED**
- `id` String(36) primary key.
- `organization_id` foreign key, not null, indexed.
- `user_id` foreign key, not null, indexed.
- `role_id` foreign key to roles, nullable. A member with no role has an empty permission set and can do nothing but read public endpoints.
- `created_at` DateTime.
- There is no database uniqueness constraint on the pair, but the create endpoint checks for an existing membership before inserting.

**permissions** — the global code catalogue. **IMPLEMENTED**
- `id` String(36) primary key.
- `code` String(100), unique, not null.
- `description` Text, generated from the code at seed time.
- Enforcement never reads this table; it reads `roles.permissions_json`.

**forms** — the form definition and its draft. **IMPLEMENTED**
- `id` String(36) primary key.
- `organization_id` foreign key, not null, indexed.
- `name` String(200), not null.
- `description` Text.
- `status` String(20), default `draft`; values `draft`, `published`, `archived`.
- `active_version` Integer, default 0. Zero means never published.
- `draft_schema_json` JSON. The working schema, shape described in 7.3.
- `created_at`, `updated_at` DateTime, the second maintained by `onupdate`.

**form_versions** — immutable published snapshots. **IMPLEMENTED**
- `id` String(36) primary key.
- `form_id` foreign key, not null, indexed.
- `organization_id` foreign key, not null, indexed.
- `version` Integer, not null. Starts at 1 and increments per publish; not unique at the database level, but the publish path derives it from `active_version + 1`.
- `schema_json` JSON. A copy of the draft at publish time, never modified afterwards.
- `published_by` String(36), the user id, nullable.
- `published_at` DateTime.

**form_sections** — normalized sections of a published version. **IMPLEMENTED**
- `id`, `form_version_id` foreign key indexed, `name` String(200), `position` Integer.

**form_fields** — normalized fields of a published version. **IMPLEMENTED**
- `id` String(36) primary key, documented as the stable field UUID that survives re-publishing because it is regenerated per publish; code that must match fields across versions matches on `field_key`, not on this id.
- `form_version_id` foreign key indexed.
- `section_id` foreign key to form_sections, nullable.
- `field_key` String(150), not null.
- `label` String(255), not null.
- `field_type` String(50), not null.
- `config_json` JSON, holds `options`, `formula`, `max` and sub-field definitions.
- `position` Integer.
- `is_required` Boolean.
- `is_archived` Boolean, default false.

Important structural fact: **`FormField` has no `form_id` column.** A field belongs to a version through its section. Field archival is expressed in two places at once — the flag on this row and an `archived: true` entry on the field object inside the form's JSON schema, which is the copy the renderer actually reads. A query against `FormField.is_archived` therefore describes published history, not the current draft. This is the reason the archive-forms endpoint counts archived fields from the JSON schema rather than from this table.

**company_categories** — the tenant's category taxonomy. **IMPLEMENTED**
- `id`, `organization_id` foreign key indexed, `name` String(100), `description` Text, `color` String(16) default `#1f7a4d`, `icon` String(50) default `building`, `position` Integer, `is_archived` Boolean, `created_at`, `updated_at`.

**company_statuses** — the tenant's status taxonomy; same columns as categories minus `icon`. **IMPLEMENTED**

**companies** — the central business record. **IMPLEMENTED**
- `id` String(36) primary key.
- `organization_id` foreign key, not null, indexed.
- `form_id` foreign key to forms, nullable.
- `form_version` Integer, nullable. The version the record's custom values were captured against; null when no form was linked at creation.
- `name` String(255), not null.
- `category` String(100), default empty. Free text that is matched against the taxonomy by name.
- `status` String(100), default `Active`.
- `registration_number` String(100), `establishment_date` String(20), `contact_person` String(200), `telephone` String(100), `email` String(320), `website` String(300), `region` String(100), `postal_code` String(20), `description` Text, `address` Text, `city` String(100), `country` String(100) — all defaulting to empty strings.
- `latitude` Float nullable, `longitude` Float nullable. WGS84 decimal degrees, six decimals on write from the client, unconstrained in the database beyond the API's range checks.
- `custom_fields_json` JSON, default `{}`. Field key to value.
- `version` Integer, default 1, incremented on every patch.
- `is_archived` Boolean, default false. This is the soft delete.
- `created_by`, `updated_by` String(36), nullable user ids.
- `created_at`, `updated_at`.
- Nine of these columns (`status`, `registration_number`, `establishment_date`, `contact_person`, `telephone`, `email`, `website`, `region`, `postal_code`) are listed in `ADDED_COLUMNS`, so an older database file gains them automatically with `ALTER TABLE` at start-up.

**attachments** — uploaded files linked to a company. **IMPLEMENTED**
- `id`, `organization_id` foreign key indexed, `company_id` foreign key nullable indexed, `filename` String(255), `content_type` String(150), `size_bytes` Integer, `checksum` String(64) holding the SHA-256 hex digest, `storage_path` String(500) holding the path relative to the working directory, `created_by`, `created_at`.

**map_datasets** — imported map layers and offline tile packs. **IMPLEMENTED**
- `id`, `organization_id` foreign key indexed, `name` String(200), `format` String(20) default `geojson` (values used: `geojson`, `mbtiles`, and the accepted-but-unrendered `kml`, `kmz`, `shapefile`), `size_bytes` Integer, `storage_path` String(500), `geojson_data` JSON holding an inline overlay when uploaded through the geojson endpoint, `is_active` Boolean default true, `created_at`.

**sync_operations** — the server-side operation log. **IMPLEMENTED**
- `operation_id` String(36) primary key — the client's operation id, which is what makes replay idempotent.
- `organization_id` foreign key indexed, `device_id` String(36) (the web client uses the literal `"web"`), `entity_type` String(50), `entity_id` String(36), `op_type` String(20), `status` String(20) default `pending` (values `pending`, `applied`, `conflict`, `failed`; `duplicate` is reported per operation in the response without a row), `created_at`.
- `payload_json` JSON — the client's payload, stored so a retry can re-apply it.
- `base_version` Integer — the client's version at queue time, used for conflict detection on replay.

**conflict_records** — outstanding and resolved conflicts. **IMPLEMENTED**
- `id`, `organization_id` foreign key indexed, `company_id` String(36) (no foreign key, so a conflict survives company deletion), `company_name` String(255), `field_key` String(150), `local_value` JSON, `server_value` JSON, `local_version` Integer, `server_version` Integer, `status` String(20) default `open` (values `open`, `resolved`), `resolved_by` String(36), `resolved_at` DateTime nullable, `created_at`.

**audit_logs** — the append-only activity trail. **IMPLEMENTED**
- `id`, `organization_id` foreign key indexed, `user_id` String(36) nullable, `user_email` String(320) captured at write time, `action` String(100) (dotted verb such as `company.update`), `entity_type` String(50), `entity_id` String(36), `details_json` JSON, `created_at`.
- There is no update or delete path for this table anywhere in the code; the API exposes only a read.

**record_versions** — per-change version records for synchronized entities. **IMPLEMENTED**
- `id`, `organization_id` indexed, `entity_type` String(50), `entity_id` String(36), `version` Integer, `device_id` String(36) nullable, `updated_at`.
- Written by the sync engine on every successful push; the Synchronization Centre's "Version records" card and its history list read this table.

**saved_filters** — named filter sets. **IMPLEMENTED**
- `id`, `organization_id` foreign key indexed, `name` String(200), `screen` String(50) default `companies`, `filters_json` JSON holding `{search, category, status}`, `created_by`, `created_at`.

**notifications** — the notification feed. **IMPLEMENTED (schema and endpoints) / PARTIAL (never written)**
- `id`, `organization_id` foreign key indexed, `user_id` String(36) indexed nullable, `kind` String(50) default `info`, `title` String(300) not null, `body` Text, `is_read` Boolean default false, `created_at`.

**company_locations** — modelled, not used. **PARTIAL**
- `id`, `company_id` foreign key indexed, `label` String(200) default "Main", `latitude` Float not null, `longitude` Float not null, `is_primary` Boolean, `accuracy` String(50), `source` String(50).
- The table is created by `create_all` but no router, service or screen reads or writes it. A company has exactly one location, held on the companies row itself. Multiple locations are **PLANNED**; this table is the reservation.

**devices** — modelled, not used. **PARTIAL**
- `id`, `user_id` nullable, `organization_id` indexed, `device_name` String(200), `platform` String(50), `last_seen_at` DateTime.
- Never written. Device identity in sync operations is the literal string `"web"` in the browser client, so real device registration is **PLANNED**.

The count of tables above is twenty-two. Twenty are actively used in the request path; two (`company_locations`, `devices`) are created by `create_all` but have no read or write path anywhere in the application, and are retained as the schema reservation for the features described in section 14.

### 7.3 The form schema document

Three different places hold a form schema, with one canonical shape.

The schema object has two optional top-level arrays and may also carry a flat list:

- `sections`: an array of objects, each `{id?, name, fields}` where `fields` is an array of field objects.
- `fields`: an optional flat array used when a schema has no sections; the renderer falls back to it.
- `settings`: optional object reserved for form-level settings; currently unused by any screen.

A field object:

- `key` — string, required, the storage key inside `custom_fields_json`. Must be stable across versions.
- `label` — string, the visible name.
- `type` — one of the 61 registered type strings (7.4).
- `required` — boolean.
- `archived` — boolean, optional; true hides the field from entry and skips its validation while keeping stored values.
- `archived` is the only flag the server writes. The client-side schema type also declares optional `archived_at` and `archive_reason` properties, but the archive endpoint sets neither, so they are always absent unless a caller writes them into the draft schema through `PATCH /forms/{id}`.
- `config` — object, optional; `options` is an array of strings or of `{label, value}` objects; `formula` is the expression string for `formula` fields; `max` is the rating maximum; `fields` is the sub-field array for repeating types, each sub-field `{key, label, type, required}`.

Where the three copies live:

1. `forms.draft_schema_json` — the editable copy that the builder reads and writes; the authoritative source for editing and preview.
2. `form_versions.schema_json` — the immutable published copy.
3. `form_sections` plus `form_fields` rows — a normalized projection of each published version, used for querying field counts and for the "archived fields" count on the archive screen.

When a record renders its form, the client uses the published `schema_json` of the record's `form_version` when that version exists, and otherwise the form's active schema or draft. Values continue to resolve by `key`, so a field archived after the record was filled still shows its stored value in the read-only view if the key remains in the schema with `archived: true`, and disappears if the field was deleted outright. **IMPLEMENTED**

### 7.4 The field-type registry and its 61 types

Nine categories hold 61 types. Each type declares a label, a category, a default value, optional options support, an optional multi-value flag, an optional validator and an optional formatter. The counts are exact.

Text — 9 types: `text` Short Text, `textarea` Long Text, `password` Password, `search` Search, `email` Email (validates the address shape), `telephone` Telephone, `url` Website URL (validates an http or https prefix), `barcode` Barcode / SKU, `richtext` Rich Text.

Numeric — 6 types: `integer` Integer (whole-number check), `decimal` Decimal (numeric check), `currency` Currency (formatted as a number followed by EUR), `percentage` Percentage (formatted with a per-cent sign), `rating` Rating (formatted as "x / 5", maximum configurable), `duration` Duration (hours, numeric check).

Date & Time — 4 types: `date` Date, `time` Time, `datetime` Date & Time, `daterange` Date Range (two values).

Selection — 9 types: `select` Dropdown, `combobox` Searchable Dropdown, `multiselect` Multi-Select, `radio` Radio Buttons, `checkbox` Checkbox, `checkboxgroup` Checkbox Group, `toggle` Toggle Switch, `optionlist` Select All / None List, `matrix` Matrix / Grid. All but `checkbox` and `toggle` accept an options list; `multiselect`, `checkboxgroup`, `optionlist` and `matrix` are multi-value.

Geographic — 10 types: `country`, `region` Region / State, `city`, `address`, `postalcode` Postal Code, `latitude` (range check), `longitude` (range check), `coordinates` (a latitude-longitude pair), `mappicker` Choose on Map, `geofence` Geographical Area (centre plus radius).

Media & Files — 4 types: `image` Upload Photograph, `document` Upload Document, `multifile` Upload Multiple Files, `filelist` Attachment List. All four store a value string or list; none of them uploads a file on their own — attachment uploads happen through the separate attachment endpoint. This makes them effectively reference fields whose value is a file name or URL. **PARTIAL**

Structure — 5 types: `section` Section, `repeating` Repeating Section, `repeating_section` Repeating Section (alias), `divider` Divider, `heading` Heading / Help Text. The repeating types carry sub-field definitions and are the only ones whose value is an array of objects.

Advanced — 6 types: `formula` Formula, `relationship` Relationship, `reference` Reference, `autonumber` Auto Number, `signature` Signature, `uuid` Unique Identifier. Of these, only `formula` has real behaviour (section 6.5). `autonumber` and `uuid` render as ordinary text inputs and do not generate values. **PARTIAL**

Organizational — 8 types: `organization` Organization, `user` User, `status` Company Status, `category` Company Category, `tags` Tags, `priority` Priority, `owner` Account Manager, `department` Department. `status`, `category`, `priority` and `department` accept option lists; `tags` is multi-value. None of them queries another table; they store the chosen text. **PARTIAL**

The unknown-type fallback resolves to a definition with the raw type as its label, category Text and no validator, so a schema containing a type this build does not know still renders as a text input rather than crashing. **IMPLEMENTED**

### 7.5 Relationships in words

- Organization 1-to-many: users through memberships, roles, forms, form versions, companies, categories, statuses, attachments, map datasets, sync operations, conflicts, audit rows, record versions, saved filters, notifications. There is no cascade delete at the database level; the organization delete endpoint refuses while companies or forms exist, so orphans cannot be produced through the API.
- User many-to-many Organization through organization_members, with the role on the join row.
- Form 1-to-many FormVersion; FormVersion 1-to-many FormSection; FormVersion 1-to-many FormField; FormSection 1-to-many FormField. A field belongs to a version, not to a form.
- Company many-to-one Form through `form_id`, plus an integer `form_version` naming which published version the values were captured against. This pair is what keeps historical values readable after the form changes.
- Company 1-to-many Attachment. The company id is nullable on the attachment so an attachment can exist unattached, but the upload endpoint always requires it.
- Company 1-to-many ConflictRecord by loose id (no database foreign key). Deleting a company does not delete its conflicts; the archive screen and the conflict list treat them separately.
- Category 1-to-many Company by name, not by id. Renaming a category rewrites the string on every matching company in the same transaction. This is the most consequential denormalization in the schema: it keeps the company row self-contained and makes import and export trivial, at the cost of needing the cascade on rename and of allowing companies whose category does not exist in the taxonomy.
- SyncOperation and RecordVersion reference companies by id only, without foreign keys, so history survives deletion.
- Audit rows reference everything by id strings and additionally record the actor's email, so they survive user and entity deletion.

### 7.6 Data flows, end to end

Company creation: browser form → validation → `POST /api/v1/companies` with the org id in a header or query → token and membership resolution → permission check `companies.create` → range validation → gazetteer fill → new row at version 1 → audit row → response → browser writes the row to IndexedDB → screens refresh. **IMPLEMENTED**

Company read for the map: IndexedDB read first for instant paint → `GET /api/v1/companies` → merge, with server rows winning on id → filter by search, category, status → marker layer rebuild → counters. **IMPLEMENTED**

Form publish: builder saves draft → `PATCH /api/v1/forms/<id>` with `draft_schema_json` → publish → new FormVersion with the next number and a copy of the draft → sections and fields normalized into rows → `active_version` incremented and status set to published → audit → response with the version number → list refresh. **IMPLEMENTED**

Import: file chosen → `POST /api/v1/import/upload` multipart → parsed server-side → headers, preview, row count, suggested mapping returned → user adjusts the mapping → the browser rewrites each row's keys according to the mapping and posts `{format, rows, mapping: {}}` to `POST /api/v1/import/execute` → server inserts companies, skips nameless rows, geocodes by city → audit → counts returned → screens refresh. **IMPLEMENTED**

Export: parameter set chosen → `GET /api/v1/export?format=…` → filter, order, serialize, audit, stream → browser saves the blob. **IMPLEMENTED**

Offline write: modal save → transport failure → queue entry plus local row in IndexedDB → UI update → later "Sync now" → `POST /api/v1/sync/push` → per-operation apply, duplicate suppression, conflict detection → results → queue entries marked and removed → `geocorp:synced` → screens reload. **IMPLEMENTED**

Backup: `POST /api/v1/backup` → ZIP built from the database file plus the storage tree → manifest with a checksum → stored under `storage/backups/<org>/` → listing shows it → download streams it → verify re-reads it. **IMPLEMENTED (restore PARTIAL)**

Tile serving: Leaflet requests `/api/v1/tiles/osm/z/x/y.png` → the API checks its disk cache → on a miss fetches from the upstream OSM tile server → stores the bytes → returns the image with an aggressive cache header. The MBTiles path instead reads the uploaded pack with a TMS y-flip and returns the stored image for that tile. **IMPLEMENTED**

### 7.7 Data volume and integrity characteristics

- Every list endpoint returns the full set for the tenant; there is no server-side pagination on companies. The interface paginates in the browser at 20 rows. For the seeded 59 companies this is irrelevant; for tens of thousands the design would need server pagination. **PARTIAL** (by design at this scale).
- There is no foreign-key cascade and no `ON DELETE` action anywhere; integrity is maintained by handler logic.
- Transactions: each request commits its own work. Bulk operations commit once at the end, so a failure mid-list leaves the earlier rows committed. Documented as a limitation in 14.
- Indexes exist on every `organization_id` used for tenant filtering, on `users.email`, and on the primary keys. There are no composite indexes; the queries that filter by organization and then by `is_archived` rely on the organization index and a scan within the tenant.

---
## 8. API reference — every endpoint, with request and response shapes

### 8.0 Conventions that apply to every endpoint

- Base URL in development: `http://127.0.0.1:8000` for direct API access; the browser normally reaches the API through the frontend origin, whose server proxies `/api` to port 8000. Every path below is shown from the root.
- Prefix: all business endpoints begin `/api/v1`. Two root endpoints sit outside the prefix.
- Authentication: one of `Authorization: Bearer <token>`, `X-Auth-Token: <token>`, `?token=<token>`, or the `geocorp_sid` / `geocorp_session` cookie, in that order of precedence (section 5.2).
- Tenant: one of `X-Organization-Id: <org id>`, `?org=<id>`, `?organization_id=<id>`, or the `org` claim inside the token, in that order.
- Content type: JSON in and JSON out except where noted (multipart file uploads, and the binary download endpoints).
- Errors: a JSON body of the form `{"detail": "<message>"}` with one of these status codes: 400 for a malformed request the schema let through, 401 for missing or invalid credentials, 403 for a permission or membership failure, 404 for an object that does not exist in the caller's tenant, 409 for a conflict with existing data, 413 for an oversized upload, 422 for a validation failure (including Pydantic body errors, which carry a list of field locations and messages), 500 for an unhandled server error.
- The OpenAPI document at `/openapi.json` and the interactive documentation at `/docs` are enabled and authoritative for the exact schema of every body. The counts below are from the live document at the time of writing: **96 operations** in total, 94 tagged and 2 untagged.

Tag census across the 96 operations: attachments 2, audit 1, auth 3, backup 5, categories-statuses 14, companies 11, diagnostics 1, forms 10, import-export 4, maps 9, organizations 15, settings-filters-notifications 11, sync 6, tiles 2, untagged 2.

Serialization note that applies to companies: the list endpoint returns the fields in 8.4 without `record_version`, `sync_status` or `attachments`; the single-company endpoint adds those three. All other shapes are identical between list and detail.

### 8.1 Root and platform endpoints (2 operations, untagged)

`GET /` — the service banner. No authentication. Response `{"service": "geocorp-gis-api", "version": "1.0.0", "docs": "/docs"}`. **IMPLEMENTED**

`GET /health` — liveness probe. No authentication, no database access. Response `{"status": "ok", "service": "geocorp-gis-api"}`. Used by deployment health checks and by the browser's watchdog to decide whether the API is reachable. **IMPLEMENTED**

### 8.2 Authentication (3 operations)

`POST /api/v1/auth/login` — exchange credentials for a token. No authentication required. Request body `{email, password}`. Success 200 with `{token, user: {id, email, name}, organizations: [{id, name, slug}]}` and a `Set-Cookie: geocorp_sid=<token>; HttpOnly; SameSite=Lax; Path=/; Max-Age=43200`. Failure 401 `{"detail": "Invalid email or password"}` for a wrong email or password; 403 `{"detail": "Account deactivated"}` for an inactive user. **IMPLEMENTED**

`GET /api/v1/auth/me` — the session descriptor and permission source. Requires a token. Optional tenant selectors as in 8.0. Success 200 with `{id, email, name, organizations: [<org id>, …], permissions: [<code>, …]}` where `permissions` is the sorted permission array of the caller's role in the selected organization, and an empty array when no organization could be resolved. Side effect: re-issues the session cookie so an active tab keeps its session. The `organizations` field here is an array of ids, unlike the login response which carries objects. **IMPLEMENTED**

`POST /api/v1/auth/logout` — clears the session cookie. Requires nothing; idempotent. Response `{"ok": true}`. Note that this does not invalidate an already-issued bearer token. **IMPLEMENTED**

### 8.3 Organizations, members and roles (15 operations)

Org selection note: every endpoint in this group that takes `organization_id` in its path or body operates on that organization, while the caller's own tenant context — used for the audit row and for the permission check — comes from the request as described in 8.0. Creating or altering an organization different from one's own therefore requires the permission code in one's own tenant; the check is `settings.organization.manage` on the caller's tenant, not membership in the target.

`GET /api/v1/organizations/mine` — the caller's memberships. Requires a token; any authenticated user. Response 200: array of `{id, name, slug, description}`. **IMPLEMENTED**

`GET /api/v1/organizations` — every organization in the deployment. Requires `settings.organization.manage`. Response 200: array of `{id, name, slug, description}` ordered by name. **IMPLEMENTED**

`GET /api/v1/organizations/{organization_id}` — one organization. Requires a token; any authenticated user (deliberately more open than the list so a member can read their own tenant's profile). Response 200: `{id, name, slug, description}`. 404 `{"detail": "Organization not found"}`. **IMPLEMENTED**

`POST /api/v1/organizations` — create a tenant. Requires `settings.organization.manage`. Body `{name, slug?, description?}`. Behaviour: the slug defaults to the lowercased name with spaces replaced by hyphens; a duplicate slug yields 409 `{"detail": "Organization slug already in use"}`. The server then creates the four baseline roles, the caller's administrator membership and the default taxonomy (14 categories, 5 statuses) inside the new organization, and writes `organization.create`. Response 200: `{id, name, slug, description}`. **IMPLEMENTED**

`PATCH /api/v1/organizations/{organization_id}` — update name, slug or description. Requires `settings.organization.manage`. Body: any subset of `{name, slug, description, settings}`. a `settings` object is merged into `settings_json` with a single-level `dict.update`, so each top-level key it carries replaces the stored key wholesale, including when both values are objects. Keys the payload does not mention are preserved. Response 200: the updated organization. 404 when missing. The audit row is `organization.update` with the changed key list. **IMPLEMENTED**

`DELETE /api/v1/organizations/{organization_id}` — remove a tenant. Requires `settings.organization.manage`. If the organization still has companies or forms, 409 with `{"detail": "Organization still holds N companies and M forms. …"}`. Otherwise the row is hard-deleted and the response is `{"deactivated": true}` — the response key says "deactivated" although the operation was a delete; the screen and OpenAPI summary both use the word "Deactivate". Read the behaviour, not the label. Audit `organization.delete`. **IMPLEMENTED**

`GET /api/v1/organizations/users` — members of the caller's organization. Requires `settings.users.manage`. Response 200: array of `{id, user_id, email, name, role_id, role_name, is_active}`. **IMPLEMENTED**

`POST /api/v1/organizations/users` — add a user or attach an existing one. Requires `settings.users.manage`. Body `{email, name?, password, role_id?}`. Behaviour: if the email exists globally, the endpoint refuses with 409 `{"detail": "User already exists"}` rather than attaching the existing account, so adding a colleague who already belongs to another tenant is not possible through this endpoint; that is a documented limitation. `role_id` must exist, otherwise 400 `{"detail": "Role not found"}` (existence by id, not membership of this organization). Response 200: the created member row `{id, user_id, email, name, role_id, role_name, is_active}`. **IMPLEMENTED**

`PATCH /api/v1/organizations/users/{user_id}` — change a member. Requires `settings.users.manage`. The path parameter is the user id. Body: any subset of `{name, role_id, is_active}`. A `role_id` that does not exist yields 400 `{"detail": "Role not found"}`; the check is existence by id, not that the role belongs to the caller's organization. Response 200: `{id, email, name, role_id, is_active}`. 404 `{"detail": "User not found"}` when the user does not exist, or `{"detail": "User is not a member of this organization"}` when the membership is absent. Audit `user.update`. **IMPLEMENTED**

`DELETE /api/v1/organizations/users/{user_id}` — remove a membership. Requires `settings.users.manage`. Response `{"removed": true}`. The user account itself is not deleted. **IMPLEMENTED**

`GET /api/v1/organizations/roles` — the tenant's roles. Requires `settings.roles.manage`. Response 200: array of `{id, name, description, permissions}` where `permissions` is a string array. **IMPLEMENTED**

`POST /api/v1/organizations/roles` — create a role. Requires `settings.roles.manage`. Body `{name, description?, permissions: [<code>, …]}`. Unknown codes are stored without complaint. Response 200: the created role. **IMPLEMENTED**

`PATCH /api/v1/organizations/roles/{role_id}` — update a role. Requires `settings.roles.manage`. Body: any subset of `{name, description, permissions}`. Response 200: the updated role. 404 `{"detail": "Role not found"}`. **IMPLEMENTED**

`POST /api/v1/organizations/roles/{role_id}/duplicate` — copy a role. Requires `settings.roles.manage`. The copy is named "<name> (copy)" with the same description and permissions. Response 200: the new role. **IMPLEMENTED**

`DELETE /api/v1/organizations/roles/{role_id}` — delete a role. Requires `settings.roles.manage`. Refused with 409 `{"detail": "Role is assigned to N member(s). Reassign them first."}` while any member holds it. Otherwise the row is deleted outright — despite the handler name `archive_role`, the OpenAPI summary "Archive Role", the docstring's claim that roles are archived, and a response of `{"archived": true}`. No archive flag exists on the role model. Audit `role.archive`. **IMPLEMENTED (with misleading naming)**

### 8.4 Companies (11 operations)

`GET /api/v1/companies` — list. Requires `companies.view`. Query `include_archived` (boolean, default false). Response 200: an array of company objects with these keys: `id`, `organization_id`, `form_id`, `form_version`, `name`, `category`, `status`, `registration_number`, `establishment_date`, `contact_person`, `telephone`, `email`, `website`, `region`, `postal_code`, `description`, `address`, `city`, `country`, `latitude`, `longitude`, `custom_fields_json`, `version`, `is_archived`, `created_by`, `updated_by`. No pagination; the full tenant set is returned. **IMPLEMENTED**

`GET /api/v1/companies/{company_id}` — detail. Requires `companies.view`. Response 200: the same object plus `record_version` (equal to `version`), `sync_status` ("Pending Sync" when at least one sync operation for this company has status `pending` or `failed`, else "Synchronized"), and `attachments`: an array of `{id, filename, content_type, size_bytes, checksum, created_at}`. 404 `{"detail": "Company not found"}`. **IMPLEMENTED**

`GET /api/v1/companies/{company_id}/attachments` — the attachment list alone. Requires `companies.view`. Response 200: the same attachment array, ordered by creation time ascending. 404 when the company is not in the tenant. **IMPLEMENTED**

`POST /api/v1/companies` — create. Requires `companies.create`. Body: `name` required; every other column optional with the defaults listed in 7.2, plus `custom_fields_json` (object, default empty) and `form_id` (string or null). Validation as in 6.1: latitude range, longitude range, the "@" check on email. Behaviour: when coordinates are absent and a city is present, the gazetteer fills them; the version starts at 1; `created_by` and `updated_by` are the caller; an audit row `company.create` is written. Response 200: the serialized company. **IMPLEMENTED**

`PATCH /api/v1/companies/{company_id}` — update. Requires `companies.edit`. Body: any subset of the create fields, every one optional. Behaviour: only the fields present in the body are written; the version increments by one unconditionally; when `city` is present and neither coordinate is present, the gazetteer re-runs; `updated_by` is set; an audit row `company.update` records the changed field names. Response 200: the serialized company with the new version. 404 when missing or foreign. **IMPLEMENTED**

`DELETE /api/v1/companies/{company_id}` — soft archive. Requires `companies.archive`. Behaviour: sets `is_archived` true, increments the version, writes `company.archive`. Response `{"id": <id>, "is_archived": true}`. The record is not removed from the database. **IMPLEMENTED**

`POST /api/v1/companies/{company_id}/restore` — undo the archive. Requires `companies.archive`. Response `{"id": <id>, "is_archived": false}`; writes `company.restore`. **IMPLEMENTED**

`POST /api/v1/companies/{company_id}/permanent-delete` — destroy one record. Requires `companies.delete`. The row is deleted outright (its attachments and conflicts are not cascaded; attachment rows remain and their files stay on disk). Response `{"deleted": true}`; writes `company.permanent_delete` with the company's name captured before deletion. **IMPLEMENTED**

`POST /api/v1/companies/bulk-archive` — archive many. Requires `companies.archive`. Body: a bare JSON array of id strings, for example `["id1", "id2"]`. An empty array yields 400 `{"detail": "No ids supplied"}`. Ids from other tenants are silently skipped. Response `{"archived": <count>}`; one audit row `company.bulk_archive`. **IMPLEMENTED**

`POST /api/v1/companies/bulk-restore` — restore many. Same shape and rules as bulk-archive; response `{"restored": <count>}`; audit `company.bulk_restore`. **IMPLEMENTED**

`POST /api/v1/companies/bulk-delete` — destroy many. Requires `companies.delete`. Same array body, 400 when empty. Response `{"deleted": <count>}`; audit `company.bulk_delete`. This is the destructive bulk path and the one the interface no longer calls from the archive-style button — see 3.7. **IMPLEMENTED**

### 8.5 Forms and fields (10 operations)

`GET /api/v1/forms` — list. Requires `forms.view`. Response 200: array of `{id, name, description, status, active_version, draft_schema_json}` — five fields plus the draft; the list does **not** include `organization_id` or `active_schema_json`. A caller that needs the published schema calls the single-form endpoint. **IMPLEMENTED**

`GET /api/v1/forms/{form_id}` — one form with its published schema. Requires `forms.view`. Response 200: `{id, name, description, status, active_version, draft_schema_json, active_schema_json}` where `active_schema_json` is the `schema_json` of the active version, or null when the form has never been published. 404 `{"detail": "Form not found"}` when missing or foreign. **IMPLEMENTED**

`GET /api/v1/forms/{form_id}/fields` — the form's draft fields, flattened. Requires `forms.view`. Behaviour: reads the **draft** schema (not the published versions, and not the `form_fields` table) and returns one object per field, spread from the field object itself with two additions: `section` (the section name) and `field_key` (the field's own key). Because the object is spread, the response also carries whatever the draft field holds — `label`, `type`, `required`, `archived`, `config` and any extra keys. A form with three published versions therefore returns only the current draft's fields. 404 `{"detail": "Form not found"}`. **IMPLEMENTED (draft projection, not normalized rows)**

`GET /api/v1/forms/{form_id}/versions` — publish history. Requires `forms.view`. Response 200: array of `{version, published_by, published_at, field_count}` ordered by version ascending; `field_count` is computed from the stored schema, and neither the version id nor the schema itself is returned. 404 when the form is missing or foreign. **IMPLEMENTED**

`POST /api/v1/forms` — create a draft. Requires `forms.create`. Body `{name, description?}`. Behaviour: status `draft`, `active_version` 0, an empty draft schema `{"sections": [], "fields": []}`, audit `form.create`. Response 200: `{id, name, status}` only. **IMPLEMENTED with a short response**

`PATCH /api/v1/forms/{form_id}` — update the draft. Requires `forms.edit`. Body: any subset of `{name, description, draft_schema_json, status}`. The whole `draft_schema_json` is replaced, not merged — the builder always sends the complete document. Response `{"id": <id>, "status": <status>}`; audit `form.update`. **IMPLEMENTED**

`POST /api/v1/forms/{form_id}/publish` — freeze a version. Requires `forms.publish`. Behaviour, in order: take `active_version + 1`; copy `draft_schema_json` into a new `FormVersion` with the caller as publisher; insert one `FormSection` per section and one `FormField` per field, with positions and the required flag; set `active_version` and status `published`; write `form.publish` with the version number. Response 200: `{"id": <id>, "version": <n>, "status": "published"}`. **IMPLEMENTED**

`POST /api/v1/forms/{form_id}/duplicate` — copy a form. Requires `forms.create` (not `forms.edit`). The copy is named "<name> (copy)", starts as a draft with the same draft schema and description, and records `form.duplicate`. Response 200: `{id, name, status}`. Note that `draft_schema_json` is shared by reference in the handler, which in Python means the copy holds the same object until it is reassigned; both rows serialize independently, so the practical effect is an identical draft. **IMPLEMENTED**

`POST /api/v1/forms/{form_id}/archive` — archive a form. Requires `forms.delete`. Sets status `archived`; historical versions and company values are untouched. Response `{"id": <id>, "status": "archived"}`; audit `form.archive`. **IMPLEMENTED**

`POST /api/v1/forms/{form_id}/fields/{field_key}/archive` — archive one field. Requires `fields.archive`. Body `{field_key, reason?}` — `field_key` is required in the body even though the same value is in the path, and omitting it returns 422 from the schema before the handler runs; callers must send both, and the value in the path is the one that is matched. Behaviour: the server deep-copies the draft schema (an in-place mutation of a JSON column is invisible to SQLAlchemy's change tracking and would not persist), finds the field by key in every section, sets `archived: true` on it, and reassigns the copy so the change is stored. Idempotent. It does not set `archived_at`, does not store the reason, does not touch the `form_fields` rows and does not modify published versions. Response `{"form_id": <id>, "field_key": <key>, "archived": true}`, or 404 `{"detail": "Field not found"}`. Audit `field.archive`. **IMPLEMENTED** — corrected in this build; previously the in-place mutation persisted nothing. The reason string is accepted and discarded, which is a gap recorded in 14.1.

### 8.6 Map datasets and tiles (9 operations in the maps tag, 2 in the tiles tag)

`GET /api/v1/map-datasets` — list the tenant's datasets. Requires `maps.manage`. Response 200: array of `{id, name, format, size_bytes, is_active, storage_path}`. There is no `has_geojson` flag and no creation timestamp; a client learns whether an overlay exists by calling the geojson read endpoint. **IMPLEMENTED**

`POST /api/v1/map-datasets` — create a dataset record. Requires `maps.import`. Body is query parameters, not JSON: `name` (required) and `format` (default `geojson`; the server does not validate the value, so any string is accepted and stored). Response 200: `{id, name, format}`. Audit `mapdataset.create`. **IMPLEMENTED**

`PATCH /api/v1/map-datasets/{dataset_id}` — rename or toggle. Requires `maps.manage`. Query parameters `name?` and `is_active?` (boolean). Response 200: `{id, name, format, is_active}`. 404 `{"detail": "Dataset not found"}` when missing or foreign. Audit `mapdataset.update`. **IMPLEMENTED**

`DELETE /api/v1/map-datasets/{dataset_id}` — delete a dataset and its stored file. Requires `maps.manage` (not `maps.delete`). Response `{"deleted": true}`. 404 `{"detail": "Dataset not found"}`. The stored `.mbtiles` file is removed from disk when `storage_path` is set and the remove succeeds; a filesystem error is swallowed and the row is deleted regardless. Audit `mapdataset.delete`. **IMPLEMENTED**

`POST /api/v1/map-datasets/{dataset_id}/geojson` — attach an overlay. Requires `maps.manage`. Body: a JSON object of the shape `{"geojson": <document>, "bounds": <any>}`; the handler stores `payload["geojson"]` in `geojson_data` (an empty object when the key is absent) and does not change the dataset format or size. Response 200: `{"id", "bounds"}` where `bounds` is whatever the client sent under that key, echoed back. 422 when the body is not a JSON object. A client that posts a bare GeoJSON document therefore stores `{}` — the wizard posts the wrapper shape. **IMPLEMENTED with a strict body contract**

`GET /api/v1/map-datasets/{dataset_id}/geojson` — the overlay document. **No authentication and no tenant check**, matching the tile endpoints; it returns whatever the stored document holds. Response 200: the raw stored object, or `{}` when none is attached. 404 `{"detail": "Dataset not found"}`. **IMPLEMENTED**

`POST /api/v1/mbtiles/upload` — upload a tile pack. Requires `maps.import`. Body: multipart with a `file` field and a query parameter `name` (required; the screen fills it from the dataset-name input with the file name as a fallback). Behaviour: the bytes are written to `<MAPDATA_DIR>/<organization_id>/<user_id>_<original name>`; a dataset record is created with format `mbtiles`, the byte size and `is_active` true; audit `mapdataset.upload`. Response 200: `{id, name, format: "mbtiles", size_bytes}`. Any bytes are accepted at upload time; a payload that is not an MBTiles database fails later at read time with 400 `"Invalid MBTiles file"`. **IMPLEMENTED**

`GET /api/v1/mbtiles/{ds_id}/meta` — pack metadata. Requires `maps.manage`. Reads the pack's `metadata` table and counts its tiles. Response 200: `{minzoom, maxzoom, bounds: [minLng, minLat, maxLng, maxLat], tile_count}`. Defaults when the metadata rows are missing: minzoom 0, maxzoom 14, bounds `[-180, -85, 180, 85]`. 404 `{"detail": "Dataset not found"}` when the dataset is missing or has no stored file; 400 `{"detail": "Invalid MBTiles file"}` when the file is not a readable MBTiles database. **IMPLEMENTED**

`GET /api/v1/mbtiles/{ds_id}/tiles/{z}/{x}/{y}` — one tile. **No authentication and no tenant check** — this is the one open data endpoint, kept open so an offline tile engine can render without credentials; the code comments name it as a hardening item for production. Behaviour: opens the MBTiles SQLite file, converts XYZ to TMS by flipping y to `2^z − 1 − y`, reads `tile_data` for `(zoom_level, tile_column, tile_row)` and returns it with `Content-Type: image/png`. There is no cache header on this response. 404 `{"detail": "Dataset not found"}` or `{"detail": "Tile not found"}`; 400 `{"detail": "Invalid MBTiles file"}` when the file is unreadable. **IMPLEMENTED**

`GET /api/v1/tiles/osm/{z}/{x}/{y}.png` — the basemap proxy. No authentication. Behaviour: validate the coordinate ranges (z 0 to 19, x and y within `2^z`); look for the cached file under the tile cache directory organised as `<z>/<x>/<y>.png`; on a hit return it immediately; on a miss take a per-tile lock, re-check, fetch `https://tile.openstreetmap.org/<z>/<x>/<y>.png` with the user agent `GeoCorp-GIS/1.0 (demo basemap proxy; contact: admin@geocorp.io)` and a 10-second timeout, write the bytes atomically through a `.tmp` file and a rename when the upstream answers 200, and return the file. Boundaries: an out-of-range z returns 400 `{"detail": "zoom out of range (0-19)"}`; out-of-range x or y returns 400 `{"detail": "tile coordinates out of range"}`; an upstream error, a timeout or a non-200 upstream response returns 502 `{"detail": "basemap tile unavailable"}`. Response headers `Cache-Control: public, max-age=86400`. **IMPLEMENTED**

`GET /api/v1/tiles/osm/cache` — cache statistics. No authentication. Walks the cache directory and counts `.png` files. Response 200: `{tiles, bytes, directory}`. **IMPLEMENTED**

### 8.7 Categories and statuses (14 operations)

Both collections have the same seven operations, so the description is written once with the paths spelled out.

Paths: categories use `/api/v1/categories`; statuses use `/api/v1/statuses`. **IMPLEMENTED throughout**

`GET /api/v1/categories` and `GET /api/v1/statuses` — list. Requires `companies.view`. Query `include_archived` (default false). Response 200: arrays of `{id, name, description, color, icon (categories only), position, is_archived, company_count}` ordered by position then name. **IMPLEMENTED**

`POST /api/v1/categories` and `POST /api/v1/statuses` — create. Requires `settings.categories.manage` or `settings.statuses.manage` respectively. Body `{name, description?, color?, icon?, position?}`. A duplicate name in the tenant returns 409 `{"detail": "Category already exists"}` or `{"detail": "Status already exists"}`. Response 200: the created item. **IMPLEMENTED**

`PATCH /api/v1/categories/{id}` and `PATCH /api/v1/statuses/{id}` — update. Same permission. Body: any subset of the create fields plus `is_archived`. Renaming a category rewrites the old name to the new name on every company of the tenant in the same request, so records never point at a name that has vanished; renaming a status does the same for the status column. Response 200: the updated item. 404 `{"detail": "Category not found"}` / `{"detail": "Status not found"}`. **IMPLEMENTED**

`POST /api/v1/categories/reorder` and `POST /api/v1/statuses/reorder` — set order. Same permission. Body `{"ids": [<id>, …]}`; each id's position becomes its index. Response `{"ok": true}`. Ids outside the tenant are ignored. **IMPLEMENTED**

`POST /api/v1/categories/{id}/archive` and `POST /api/v1/statuses/{id}/archive` — set `is_archived` true. Same permission. Response 200: the item. **IMPLEMENTED**

`POST /api/v1/categories/{id}/restore` and `POST /api/v1/statuses/{id}/restore` — set `is_archived` false. Same permission. Response 200: the item. **IMPLEMENTED**

`DELETE /api/v1/categories/{id}` and `DELETE /api/v1/statuses/{id}` — destroy. Same permission. Refused with 409 `{"detail": "Category is in use by N company record(s). Reassign them or archive the category instead."}` (and the status equivalent) while the name appears on any company of the tenant. Otherwise deleted; response `{"deleted": true}`. Archive is the safe alternative and the one the interface encourages. **IMPLEMENTED**

### 8.8 Settings, saved filters, notifications and the archive views (11 operations)

`GET /api/v1/settings` — the organization's settings document. Requires `settings.view`. Response 200: `{"settings": {…}}` where the object is exactly `organizations.settings_json` (an empty object when nothing has been saved). **IMPLEMENTED**

`PUT /api/v1/settings` — merge settings. Requires `settings.organization.manage`. Body `{"settings": {…}}`. Behaviour: top-level keys of the incoming object replace their counterparts; keys not present are preserved; nested objects are merged one level deep. Response 200: `{"settings": <the merged document>}`; audit `settings.update` with the changed key names. **IMPLEMENTED**

`GET /api/v1/saved-filters` — list. Requires `companies.view`. Optional query `screen` filters to one screen name. Response 200: an array of `{id, name, screen, filters, created_at}` — the filter state arrives under the key `filters`, not `filters_json`, because the handler unwraps the column — ordered **by name**, not by creation time, and not sorted by screen. **IMPLEMENTED**

`POST /api/v1/saved-filters` — create. Requires `companies.edit`. Body `{name, screen (defaults to "companies"), filters}`. Response 200: `{id, name, screen, filters}` — no timestamp, and no creator. Audit `saved_filter.create`. **IMPLEMENTED**

`DELETE /api/v1/saved-filters/{filter_id}` — delete. Requires `companies.edit`. Response `{"deleted": true}`; 404 `{"detail": "Saved filter not found"}`. **IMPLEMENTED**

`GET /api/v1/notifications` — the feed, scoped to the calling user in the tenant. Requires `settings.view`. Query `limit` (default 50). Response 200: an array of `{id, kind, title, body, is_read, created_at}` ordered newest first. Always empty in practice (6.12). **IMPLEMENTED (endpoint) / PARTIAL (no producer)**

`POST /api/v1/notifications/read-all` — mark the caller's unread notifications read. Requires `settings.view`. The update is filtered by organization **and** by the calling user (`Notification.user_id == user.id`), unlike the list endpoint. Response `{"updated": true}` — a flag, not a count. **IMPLEMENTED**

`GET /api/v1/archive/companies` — archived company list. Requires `companies.view`. Response 200: an array of six-field projections `{id, name, category, status, city, updated_at}` for every company with `is_archived` true, ordered by name — not the full company objects and not ordered by time. The Recycle Bin's first tab renders exactly these six fields. **IMPLEMENTED**

`GET /api/v1/archive/forms` — every form of the tenant, each with its archived-field count. Requires `forms.view`. Response 200: a bare array of `{id, name, status, active_version, archived_fields}`, ordered by name; there is no wrapper object and no `count` key. `archived_fields` counts field objects flagged `archived` in the form's draft schema, falling back to the active version's schema when the draft has no sections. Note the endpoint returns all forms, not only archived ones, despite its name and its screen title. **IMPLEMENTED** — corrected in this build; previously the handler raised on the empty-draft case and answered 500.

`GET /api/v1/archive/categories` — archived categories. Requires `companies.view`. Response 200: array of `{id, name, color, icon, kind: "category"}`, ordered by position. There is no archived timestamp field. **IMPLEMENTED**

`GET /api/v1/archive/statuses` — archived statuses. Requires `companies.view`. Response 200: array of `{id, name, color, kind: "status"}`, ordered by position. There is no archived timestamp field. **IMPLEMENTED**

### 8.9 Synchronization (6 operations)

`POST /api/v1/sync/push` — accept a batch. Requires `sync.manage`. Body `{"operations": [{operation_id, device_id, entity_type, entity_id, op_type, base_version, payload}]}`. Behaviour, per operation, in order: an operation id already present in `sync_operations` returns status `duplicate` and is not reapplied; otherwise a `SyncOperation` row is inserted with status `pending`; when the entity type is `company` and the op type is `create` and no company with that id exists, a company is created from the payload (skipping `id`, `organization_id` and `version`) at version 1 and the result is `accepted`; when the company exists in the tenant and `base_version` is less than its current version, an open `ConflictRecord` is written (at most one per company, `field_key` `"*"`, holding the local payload and the nine server values) and the result is `conflict`, with the company untouched; otherwise the payload is applied and the version incremented, a `RecordVersion` is written and the result is `accepted`. Response 200: `{"results": [{operation_id, status}]}`; audit `sync.push` with the operation count. Each operation row records the payload and the client's base version, and is advanced to a terminal status in the same transaction: `applied` when the data was written or the create succeeded, `conflict` when the base version was stale, `failed` when the target no longer exists. **IMPLEMENTED** — this is a correction made in the same build as this document: previously every row was left at `pending` for ever, which made the Sync Centre badge and the dashboard "Pending sync" counter impossible to clear. The stored payload and base version are what make the retry endpoint able to re-apply data rather than only reconcile a status.

`GET /api/v1/sync/pull` — the operation log. Requires `sync.manage`. Query `limit` (default 100). Response 200: array of `{operation_id, entity_type, entity_id, op_type, status, created_at}` ordered by creation time ascending. **IMPLEMENTED**

`GET /api/v1/sync/conflicts` — every conflict of the tenant, open and resolved. Requires `sync.manage`. Response 200: array of `{id, company_id, company_name, field_key, local_value, server_value, local_version, server_version, status}`. The screen filters to `status === "open"` client-side. **IMPLEMENTED**

`POST /api/v1/sync/conflicts/{conflict_id}/resolve` — settle a conflict. Requires `sync.manage`. Body `{resolution, resolved_by?}` where `resolution` is the literal `"local"` or `"server"` — the field is named `resolution`, not `strategy`. Behaviour: when `local`, every key of `local_value` that exists as a company attribute is copied onto the company and its version is incremented; when `server`, nothing is copied. In both cases the conflict status becomes `resolved`, `resolved_by` and `resolved_at` are set, and `sync.conflict.resolve` is audited. Response 200: `{"id", "status": "resolved"}`. 404 `{"detail": "Conflict not found"}`. **IMPLEMENTED**

`POST /api/v1/sync/retry-failed` — replay pending and failed operations through the server-side engine. Requires `sync.manage`. Behaviour: for each matching `SyncOperation`, `replay_operation` re-applies the stored payload with optimistic concurrency. For `create`, a company row is created from the payload at version 1 when it does not exist, with the name defaulting to "Untitled company" if the payload carries none. For `update`, a missing company marks the operation `failed`; a stale base version writes a conflict record (at most one open per company) and marks the operation `conflict`; otherwise only the twenty attributes listed in the engine's field whitelist are copied, the version increments and a `RecordVersion` row is written, and the operation becomes `applied`. For `delete`, the company is soft-archived and versioned, and the operation becomes `applied`. Any other entity type or operation type is marked `applied` as a no-op. Response 200: `{"retried": <count>}` where the count is every operation examined; audit `sync.retry`. **IMPLEMENTED** — corrected in the same build: the earlier engine carried no payload and could only reconcile statuses, so a retried update silently discarded its data.

`GET /api/v1/sync/history` — version records. Requires `sync.manage`. Query `limit` (default 100). Response 200: array of `{id, entity_type, entity_id, version, device_id, created_at}` newest first. **IMPLEMENTED**

### 8.10 Import and export (4 operations)

`POST /api/v1/import/upload` — parse and preview. Requires `data.import`. Body: multipart with a `file` field. Behaviour: the bytes are read, an empty upload returns 400 `"Empty file"`, a payload over 25 MB returns 413 `"File exceeds 25 MB limit"`; the format is chosen from the extension and a content sniff; the parser of 6.9 runs; a parse failure returns 400 `"Unsupported format: <ext>"`; a successful parse with no data rows returns 422 `"No data rows found in file"`. Response 200: `{filename, format, headers, row_count, preview (first 10 row objects), rows (every parsed row), suggested_mapping: {source column: target field}}`. **IMPLEMENTED**

`POST /api/v1/import/execute` — insert rows. Requires `data.import`. Body `{format, rows, mapping}` — `mapping` is accepted and ignored because the client applies the mapping before sending. Behaviour per row: a blank name increments `skipped`; otherwise a company is created with the eight mapped values, and when coordinates are absent but a city is present the gazetteer fills them and increments `geocoded`. Response 200: `{"created", "skipped", "geocoded"}` — there is no `failed` key; audit `import.execute` with the created and skipped counts. **IMPLEMENTED**

`GET /api/v1/export` — produce a file. Requires `data.export`. Query: `format` required, one of `csv`, `xlsx`, `json`, `geojson`, `kml` or `kmz`; `category`; `q`; `include_archived` (default false); `bbox` as `minLng,minLat,maxLng,maxLat`; `ids` as a comma-separated list. Behaviour as in 6.9. Response 200: the file bytes with `Content-Disposition: attachment; filename="companies.<ext>"` and the matching content type (`text/csv`, `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, `application/json`, `application/geo+json`, `application/vnd.google-earth.kml+xml`, `application/vnd.google-earth.kmz`). 400 for an unknown format or a malformed bbox. Audit `export` with `{format, count, category, q, bbox}`. Note the two mismatches with 6.9: rows are returned in database order rather than sorted by name, and JSON and GeoJSON are returned as parsed JSON bodies rather than as a byte stream with a content type (the filename header is set on them too). **IMPLEMENTED**

`GET /api/v1/geo/cities` — gazetteer search. Requires `companies.view`. Query `q` (default empty; an empty query returns an empty array) and `limit` (the handler accepts the parameter but does not pass it on, so the cap is the gazetteer's own fixed 8). Response 200: an array of `{city, country, latitude, longitude}` — the key is `city`, not `name` — with prefix matches first and then alphabetical order within each group. The company modal's city autocomplete does not call this endpoint; it uses a bundled copy of the same list. The endpoint is for API consumers. **IMPLEMENTED**

### 8.11 Attachments (2 operations)

`POST /api/v1/attachments` — upload. Requires `companies.edit`. Query `company_id` required. Body: multipart with a `file` field. Behaviour: the company must exist in the tenant (404 otherwise); the content type must be one of exactly seven values — `image/png`, `image/jpeg`, `image/webp`, `application/pdf`, `text/csv`, `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, `application/json` — otherwise 415 `{"detail": "Unsupported file type"}` (note that GIF is not accepted even though the image picker offers `image/*`; the server refuses it); the size limit is 25 MB, and exceeding it returns 413 `{"detail": "File exceeds size limit"}`; the bytes are hashed with SHA-256 and stored at `storage/uploads/<org>/<checksum>_<original name>` (the checksum, not a random UUID, is the file-name prefix, so the same file uploaded twice overwrites the same blob while creating a second attachment row), and an `Attachment` row is written carrying the original name, the content type, the size and the checksum; audit `attachment.create`. Response 200: `{id, filename, content_type, size_bytes, checksum}` — no URL field; a client builds `/api/v1/attachments/<id>` itself. Audit `attachment.upload`. **IMPLEMENTED**

`GET /api/v1/attachments/{attachment_id}` — download. Requires `companies.view`. Response 200: the file bytes with its stored content type and a `Content-Disposition` attachment header naming the original file. 404 when missing or foreign. **IMPLEMENTED**

### 8.12 Audit (1 operation)

`GET /api/v1/audit-logs` — the activity trail. Requires `audit.view`. Query `limit` (default 100). Response 200: an array of `{id, user_email, action, entity_type, entity_id, details_json, created_at}`, newest first. The payload of each action is returned under the key `details_json` (the column name is used verbatim, not shortened), and the actor is identified by email only — the user id is stored on the row but not returned. No pagination, no filtering, no date range. Read-only; no write endpoint exists. **IMPLEMENTED**

### 8.13 Backup (5 operations)

`GET /api/v1/backup` — list archives. Requires `settings.backup.manage`. Response 200: array of `{name, size_bytes, created_at, valid}` read from the tenant's backup directory, sorted by name descending (which, because names begin with a UTC timestamp, is newest first). `created_at` comes from each archive's manifest and `valid` is whether that manifest could be read; an unreadable archive is still listed, with `valid` false. **IMPLEMENTED**

`POST /api/v1/backup` — create an archive. Requires `backup.create`. Behaviour as in 6.11; the archive is written to `storage/backups/<org>/geocorp-backup-<UTC timestamp>.zip`. Response 200: `{path, name, size_bytes}` — the absolute server path, the file name and the size; no manifest is returned. Audit `backup.create` records the archive name. **IMPLEMENTED**

`GET /api/v1/backup/download` — stream an archive. Requires `settings.backup.manage`. Query `name` required. Response 200: the ZIP bytes. 404 `{"detail": "Backup not found"}`. **IMPLEMENTED**

`GET /api/v1/backup/verify` — check an archive. Requires `settings.backup.manage`. Query `name` required. Response 200: `{name, valid: true, size_bytes, created_at, tables, checksum}` on success. The failure shape is not a 200 with `valid: false` — a corrupt or unreadable archive raises 422 with a `detail` string, so the client must handle both a resolved `valid: true` and a rejected call. 404 `{"detail": "Backup not found"}` when the name is not in the tenant's backup directory. **IMPLEMENTED**

`POST /api/v1/backup/restore` — validate an uploaded archive. Requires `backup.restore`. Body: multipart with a `file` field. Response 200: `{restored: true, manifest: <object>, note: "Archive verified. Database replacement requires the restore worker."}`. 422 `"Backup is not readable: <reason>"` or `"Backup archive is corrupt"`. Audit `backup.restore`. **PARTIAL** — no data is replaced.

### 8.14 Diagnostics (1 operation)

`POST /api/v1/diagnostics` — client environment report. No authentication (deliberate: it must work when the session is broken). Body: `{version?, href?, user_agent?, storage?, errors?, note?}` where `storage` is a map of names to booleans and `errors` an array of strings. The handler logs one warning line to the `geocorp.diagnostics` logger carrying the payload plus three server-side facts the client cannot see: whether an `authorization` header arrived, whether an `x-organization-id` header arrived, and the sorted cookie names and the names of the security-relevant headers that were present. Response `{"ok": true}`. Nothing is stored. **IMPLEMENTED**

### 8.15 Endpoints that exist in the UI but not on the wire, and the reverse

Reality checks worth stating explicitly because a reader may assume otherwise:

- `GET /api/v1/forms/{id}` is used by the detail page; the company payload also carries `form_id` and `form_version`, so a client can link to the right version.
- The Companies screen's "Export" button calls `/export?format=csv` directly and does not pass filters; the Import/Export screen's export card is the full-featured path.
- There is no `/api/v1/map/companies` endpoint: the map reuses `/companies`.
- There is no endpoint for company locations (the `company_locations` table), no endpoint for devices, and no endpoint for scheduled jobs.
- The `POST /api/v1/companies/bulk-delete` endpoint still exists and is still correct for what it says it does; it is simply no longer wired to a button labelled "Archive".

### 8.16 Content types, sizes and headers at a glance

- JSON request bodies: `Content-Type: application/json`.
- File uploads: `multipart/form-data` with the field named `file`.
- Maximum upload: 25 MB for import files and attachments; the MBTiles upload has no explicit limit in the handler but is subject to the server's request-size limits.
- Download responses: `Content-Disposition: attachment` with a file name.
- Tile responses from the OSM proxy: `Cache-Control: public, max-age=86400` (one day) and `image/png`. The MBTiles tile endpoint sets no cache header at all.
- Every response carries no custom correlation header; there is no request id. Adding one is a documented follow-up.

### 8.17 External integrations

Exactly one outbound network dependency exists in the running system: the basemap tile proxy calls `https://tile.openstreetmap.org/<z>/<x>/<y>.png` when a tile is not cached, with a GeoCorp user agent, and stores what it receives. Everything else — geocoding, projection, clustering, formulas, import parsing — is local. **IMPLEMENTED**

This has three consequences worth stating. First, the application works with no internet connection for every feature except new basemap tiles that are not yet cached. Second, the OSM tile usage policy applies to the proxy: a production deployment should point the proxy at its own tile server or a commercial provider rather than hammering the community servers, and the code makes the upstream URL a single constant that is straightforward to redirect. Third, no analytics, error-reporting or identity provider is contacted anywhere in the codebase.

---
## 9. System behaviour: inputs, outputs, error handling and edge cases

### 9.1 The request lifecycle in the API

Every authenticated request passes through the same seven stages, in this order. **IMPLEMENTED**

1. **Transport.** Uvicorn accepts the HTTP request on port 8000. CORS middleware checks the origin against `CORS_ORIGINS` and answers a preflight `OPTIONS` request from that middleware alone; `HEAD` is permitted. A request from an origin not in the list is not blocked at the middleware level (the middleware only adds headers); it is the browser that withholds the response. Server-to-server callers are unaffected.
2. **Token extraction.** `get_current_user` reads the token in the order described in 5.2. No token yields 401 `{"detail": "Authentication required"}`; an unreadable, expired or badly signed token yields 401 `{"detail": "Invalid or expired token"}`; a subject that no longer exists or is deactivated yields 401 `{"detail": "User not found or inactive"}`.
3. **Tenant resolution.** `get_organization_id` reads the header, then the two query parameters, then the token claim. Nothing found yields 400 `{"detail": "X-Organization-Id header required"}`. No membership yields 403 `{"detail": "Not a member of this organization"}`. The membership's role is loaded and its permission array becomes the effective set.
4. **Authorization.** `require_permission(code)` compares the code against the effective set. A miss yields 403 `{"detail": "Permission denied: <code>"}` — the code is echoed, which is useful for debugging and harmless for security because the caller already knows which action they attempted.
5. **Body validation.** Pydantic validates the body and path and query parameters. A failure yields 422 with FastAPI's standard body: a `detail` array of objects each carrying `loc` (the field path), `msg` (the message), `type` (the rule name) and `input` (the rejected value).
6. **Business logic.** The handler performs the work, applies its explicit range checks (which raise 422 with a plain string detail), writes the audit row, and commits.
7. **Serialization.** The handler returns a dictionary that FastAPI serializes to JSON. Datetimes become ISO 8601 strings; there is no custom encoder for other types, so every handler converts explicitly where needed (for example `created_at.isoformat()` in list handlers).

An unhandled exception anywhere yields 500 with `{"detail": "Internal Server Error"}` and a traceback in the server log. The client shows the generic detail in an error banner. Nothing is retried automatically at the server level.

### 9.2 The request lifecycle in the browser

1. `apiFetch` builds the URL from a relative path, so the request goes to the page's own origin and the dev server's proxy forwards `/api` to port 8000. **IMPLEMENTED**
2. Headers are attached unless the call is marked as anonymous (`skipAuth`): `Authorization: Bearer <token>` and `X-Organization-Id: <org>`. There is also a persistent fallback mode: when a request that carried those headers is answered 401 with the exact detail "Authentication required" — which is what an intermediary produces when it has stripped the header before the API saw it — the client sets a module-level flag, strips both headers, appends `?token=` and `?org=` to the URL and retries that request immediately; every later call in the session then goes through the query channel from the start. A genuine invalid session answers "Invalid or expired token" instead and is not retried this way. **IMPLEMENTED**
3. There is no separate cookie retry: the single retry described above is the only automatic re-attempt, and it is keyed on the stripped-header signature. Any other 401 surfaces to the caller, and the boot-time session check signs the user out. **IMPLEMENTED**
4. A response with a non-2xx status is converted to an `ApiError` carrying the numeric status and the `detail` when it is a string; when `detail` is a list (a Pydantic 422) the whole list is serialised into the message, so the banner shows the field errors as JSON rather than a sentence. When the body is not JSON the HTTP status text is used. **IMPLEMENTED**
5. A successful authenticated response dispatches `geocorp:api-ok`, which is the signal the retry hook listens to for wake-up retries. **IMPLEMENTED**
6. A network-level failure — the fetch promise rejecting — propagates as a plain `Error`. This distinction matters: the company modal treats a transport failure as "queue it offline" and a 4xx as "show the message", and it decides between them by testing for an `ApiError` with a status below 500. **IMPLEMENTED**

### 9.3 Input handling and sanitization

- Every path identifier is a string; no handler casts an id to a number, so an arbitrary string is simply not found and yields 404. **IMPLEMENTED**
- Text fields are stored as supplied after trimming in the places that trim (import names, organization slugs). The database does not enforce lengths beyond the declared column widths; SQLite ignores them and PostgreSQL would truncate or reject depending on the column. Documented as a limitation in 14. **PARTIAL**
- HTML injection: server data reaches the DOM through React, which escapes by definition. The one place that builds raw HTML — the Leaflet popup — runs every interpolated value through an escape function that replaces the five HTML metacharacters, so a company named with a script tag renders as text. **IMPLEMENTED**
- JSON columns accept whatever JSON the client sends; nothing validates the shape of `custom_fields_json` or `settings_json` beyond "it is an object". A malformed settings document therefore cannot crash the server, but a client that writes a non-object into a key the UI expects to be an object will render oddly. **PARTIAL**
- File uploads are validated by content type and size but not by content sniffing beyond the format detection in the importer; a file claiming to be a PDF is stored as one without inspection. Documented in 11.5. **PARTIAL**
- SQL injection: every query goes through SQLAlchemy's expression language or parameters, with one exception — the two `ALTER TABLE … ADD COLUMN` statements at start-up, whose table and column names come from a constant in the source, never from user input. **IMPLEMENTED**
- Path traversal: uploaded file names are used inside a directory the server chooses, and the MBTiles path is built from the user's stored file name; a name containing `../` is not sanitised. The practical exposure is limited to authenticated users with `maps.import` writing outside the map data directory. Recorded as a hardening item in 14. **PARTIAL**

### 9.4 Output shapes and their stability

- JSON responses are plain dictionaries built in the handlers; there is no response model for most endpoints, so the OpenAPI document describes them as untyped objects. This means a handler can add a field without breaking the contract, and also that the documentation cannot enumerate fields automatically — which is why section 8 of this document enumerates them by hand from the code. **IMPLEMENTED**
- Field names are snake_case throughout; the client uses the same names, with the TypeScript interfaces in `types.ts` mirroring the server dictionaries. **IMPLEMENTED**
- Nullability: nullable database columns are serialized as JSON null (latitude, longitude, form_id, form_version); everything else is coerced to an empty string or a default at serialization time in the company and taxonomy handlers, so a client can rely on `company.city` being a string. **IMPLEMENTED**
- File responses set an explicit content type and a content disposition; the importer's diagnostics endpoint answers `{"received": true}` and nothing else.

### 9.5 Error catalogue, by the way the user experiences it

- **Wrong password.** Sign-in shows "Invalid email or password" under the password field; nothing else changes. **IMPLEMENTED**
- **Deactivated account.** Sign-in shows "Account deactivated". **IMPLEMENTED**
- **Session expired mid-use.** The first failing request signs the user out: local credentials clear, the root swaps to the sign-in screen, and the sign-in screen's error banner is empty (the user is simply returned to login). A toast is not shown, which is intentionally quiet. **IMPLEMENTED**
- **Permission denied.** The screen's data call fails with 403 and the screen shows the message "Permission denied: <code>" in its red banner. In practice the user does not reach such a screen through the interface because the navigation item is hidden; a typed URL produces this banner. **IMPLEMENTED**
- **Wrong tenant.** 403 "Not a member of this organization" in the screen's banner; the organization switcher is the fix. **IMPLEMENTED**
- **Record deleted by someone else.** The detail page shows the red alert "Company not found" with a back link. **IMPLEMENTED**
- **Validation rejected by the server.** The message from `detail` appears in the inline error area of the form or dialog; the dialog stays open so the user can correct the value. **IMPLEMENTED**
- **Network down while saving.** The modal queues the change locally and reports success with a "saved locally" phrasing; the record appears immediately with the local id. **IMPLEMENTED**
- **Network down while loading.** The screen falls back to IndexedDB where it has data, otherwise shows the error banner; fifteen screens add an automatic retry every two seconds for up to a minute. **IMPLEMENTED**
- **A tile fails to load.** The basemap renders a transparent pixel for that tile (the error-tile override), so a missing tile is a blank square rather than a broken-image icon. **IMPLEMENTED**
- **The upstream tile server is down but the API is up.** The proxy answers 502 and the map shows blank squares, retaining all markers. **IMPLEMENTED**
- **WebGL missing.** Switching to MapLibre shows the amber banner and the Leaflet engine stays selected. **IMPLEMENTED**
- **A component throws during render.** The error boundary replaces the tree with a card that names the error and offers a reload, and posts a diagnostics report. **IMPLEMENTED**
- **The whole bundle fails to boot.** After 12 seconds without a successful session check the root stops showing the splash and renders the sign-in screen, so the user is never trapped on a spinner. **IMPLEMENTED**

### 9.6 Edge cases and their exact behaviour

- A company with no name is refused on create (422 from the schema). A company whose name is only whitespace is accepted, because the schema checks the type, not the content; it renders as a marker with a "?" initial. **PARTIAL**
- A company with a latitude but no longitude is stored (only the ranges are checked, not the pairing) and does not appear on the map, because the map requires both to plot a point; it appears in the "without coordinates" list. **IMPLEMENTED**
- A city that is not in the 73-city gazetteer leaves coordinates empty without an error; the record is listed as unlocated. **IMPLEMENTED**
- Two companies with the same name are allowed; there is no uniqueness constraint on names anywhere. **IMPLEMENTED**
- A category rename that collides with an existing category name is allowed at the company level but refused at the taxonomy level only when creating a duplicate item, not when renaming onto an existing name; two taxonomy rows can therefore share a name and the colour lookup takes the first. **PARTIAL**
- Deleting a taxonomy item that is in use is refused with a 409 naming the count; archiving is the supported alternative. **IMPLEMENTED**
- Archiving an already archived company succeeds idempotently and increments the version each time. **IMPLEMENTED**
- Permanently deleting a company leaves its attachment rows and files behind; the files can be reclaimed only by removing the storage directory by hand. **PARTIAL**
- A form published with an empty draft yields a version with no fields; the client prevents this but the API allows it. **PARTIAL**
- Archiving a field twice succeeds idempotently and keeps the first archive reason unless a new one is supplied. **IMPLEMENTED**
- Importing a file whose rows all lack names creates nothing and reports `created: 0, skipped: <n>`; the completion panel still appears, which is truthful but may surprise. **IMPLEMENTED**
- Importing a file with duplicate rows creates duplicate companies; there is no duplicate detection on import even though the export card's hint mentions validation. **PLANNED**
- A bounding box with reversed corners exports nothing rather than erroring; only a malformed (non-numeric or wrong-count) box returns 400. **IMPLEMENTED**
- A deep link to a map with an id the user cannot see focuses nothing and leaves the default view; no error is shown. **IMPLEMENTED**
- A deep link with a very long id list is still parsed; only ids present in the loaded data are considered. **IMPLEMENTED**
- Requesting a tile outside the pack's zoom range returns 404 and the map shows a blank square. **IMPLEMENTED**
- Restoring a backup that is a valid ZIP but not a GeoCorp archive returns 422 with the reason; the database is untouched. **IMPLEMENTED**
- An organization with the same name but a different slug is allowed; uniqueness is on the slug only. **IMPLEMENTED**
- Deleting the last administrator's membership is permitted; the organization can be left without an administrator, and nothing warns. **PARTIAL**
- A user who belongs to two organizations sees only the active tenant's forms, companies and taxonomies; switching reloads the page so nothing from the previous tenant survives. **IMPLEMENTED**
- An operation pushed twice with the same id is reported as `duplicate` and not applied twice. **IMPLEMENTED**
- An operation whose target company was permanently deleted is marked `failed` on replay and is not resurrected. **IMPLEMENTED**
- Two devices editing the same record produce a conflict on the second push; the first push wins the version, the second becomes a conflict record with the local and server values preserved. **IMPLEMENTED**
- A conflict resolved as "Keep local" applies the whole local payload, not a field-level merge, so any server-side change in a field the local payload also contains is overwritten. **PARTIAL**
- A push for a company id that exists in another organization is treated as a create in the caller's organization only if no row with that id exists at all; because ids are UUIDs collisions do not occur in practice, and a cross-tenant id with an update operation is marked failed by the replay path rather than tampered with. **IMPLEMENTED**
- Reloading during an import leaves the wizard reset; the server has already created whatever it created, because the execute call is synchronous and committed before the response. **IMPLEMENTED**
- Offline creations carry client-generated UUIDs; after a successful push the server stores the company under that same id, so local references remain valid. **IMPLEMENTED**
- A queued operation for a company that the server deleted meanwhile replays to `failed`; the client shows the operation as failed and the user must re-create the record. **IMPLEMENTED**
- The service worker never caches `/api/` responses, so a stale company list never appears after a reconnection; the IndexedDB layer supplies offline data instead. **IMPLEMENTED**
- The basemap proxy writes to a cache directory that is never pruned; on a long-lived deployment the disk grows without bound until an operator removes it. **PARTIAL**
- A tile request with a zoom above 19 is rejected with 400; Leaflet is configured with `maxZoom: 19`, so the interface cannot generate one. **IMPLEMENTED**

### 9.7 Concurrency and simultaneous users

- Two administrators editing the same taxonomy item: last write wins, with no version check on taxonomy rows. **PARTIAL**
- Two users editing the same company through the modal: last write wins, because `PATCH` has no precondition; the record version simply increments twice. Optimistic concurrency is enforced only in the sync path, not in the interactive path. **PARTIAL**, and a deliberate simplification.
- Two users publishing the same form simultaneously: both compute `active_version + 1` from the value they read; the later commit may reuse the same version number, producing two rows with the same version. Rare in practice; recorded in 14. **PARTIAL**
- The token is per user and per login; a role change takes effect on that user's next `/auth/me` call, which the client makes on reload. **IMPLEMENTED**
- A session is not invalidated when an administrator deactivates a user: the existing token keeps working until it expires, because the deactivation check happens at login only for the password and in `get_current_user` for the user row — and `get_current_user` does re-check `is_active` on every request, so a deactivated user is refused with 401 immediately. **IMPLEMENTED** (verified by reading `get_current_user`).

### 9.8 Behaviour under load and at the edges of the data set

- The company list is unbounded and is loaded on the dashboard, the map, the companies screen and the archive screen; with 59 seeded companies in total each load is trivial. A tenant with fifty thousand companies would send a very large payload on four screens. Server pagination is **PLANNED** and is the first scaling change recommended in 14.
- The audit table is read with a limit and no index on organization plus time beyond the organization index; it is fast at the current volume.
- The tile proxy is the only place with per-request locking; it locks per tile key so concurrent requests for one tile produce a single upstream fetch, and different tiles proceed in parallel.
- The browser holds every company in memory; the map builds one Leaflet marker per located record plus cluster groups. Beyond a few thousand markers the Leaflet engine would need the marker-cluster's chunked loading, which is deliberately disabled because it breaks rendering in hidden panes. Clustering is the mitigation; a vector-tile engine (MapLibre with a proper source) is the long-term answer and is noted in 14.

---
## 10. Configuration, settings and environment

### 10.1 Backend environment variables

Configuration is read once by `app/config.py` through pydantic-settings, which reads real environment variables and an optional `.env` file in the backend working directory. **The variable names carry no prefix** — a variable is named exactly as the field below, upper-cased, and the match is case-insensitive, so `DATABASE_URL` and `database_url` both work. Unknown variables are ignored (`extra="ignore"`), so adding unrelated environment variables is safe. The settings object is cached for the process lifetime by `lru_cache`, so a change requires a restart. **IMPLEMENTED**

- `DATABASE_URL` — default `sqlite:///./app.db`. The relative path is resolved against the backend working directory. A `postgresql+psycopg://` URL switches every request to PostgreSQL; a `sqlite` URL adds `check_same_thread=False` to the engine arguments so FastAPI's thread pool can share the connection.
- `JWT_SECRET` — default `change-me-in-production`. The HMAC key for signing and verifying tokens. The default is intentionally insecure and must be replaced in any shared deployment; a token signed with the default is readable by anyone who knows the default, though not forgeable without it.
- `JWT_EXPIRE_MINUTES` — default 720 (twelve hours). The token lifetime, the session cookie lifetime and the cookie's max-age.
- `UPLOAD_DIR` — default `./storage/uploads`. Where attachments are written, one sub-directory per organization.
- `BACKUP_DIR` — default `./storage/backups`. Where backup archives are written, one sub-directory per organization.
- `MAPDATA_DIR` — default `./storage/maps`. Where MBTiles packs are written. Note the directory is `maps`, not `mapdata`, even though the field is named `mapdata_dir`.
- `CORS_ORIGINS` — default `http://localhost:5173,http://localhost:5178`. A comma-separated list; surrounding whitespace is trimmed and empty entries dropped. Credentials are allowed, so a wildcard is not appropriate here.

Two more environment variables are read outside the settings object:

- `GEOCORP_TILE_CACHE` — the basemap tile cache directory. Read at import time in `app/routers/tiles.py`, defaulting to a `tile_cache` directory beside the `app` package. Not part of the settings model, so it cannot be set through `.env` and is not visible in the diagnostics. **IMPLEMENTED**
- The standard `PYTHONPATH` requirement for the operational scripts, which import `app.*` and must be run from the backend directory with `PYTHONPATH=.` on some shells.

### 10.2 Files that configure the system

- `backend/requirements.txt` — pinned Python dependencies: FastAPI 0.115.6, Uvicorn 0.34.0 with standard extras, SQLAlchemy 2.0.36, Pydantic 2.10.4, pydantic-settings 2.7.1, python-multipart 0.0.20, PyJWT 2.10.1, bcrypt, openpyxl 3.1.5, httpx 0.28.1, psycopg with the binary extra, pytest 8.3.4.
- `frontend/package.json` — Node dependencies and the three scripts `dev`, `build` (which runs `tsc -b` before `vite build`) and `preview`.
- `frontend/vite.config.ts` — the dev server host `0.0.0.0`, port 5173, `allowedHosts: true`, and the `/api` proxy to `http://127.0.0.1:8000` with `changeOrigin`.
- `frontend/tailwind.config.js` — the design tokens described in 10.5, plus a `safelist` of class names that must survive purging: layout classes applied from string constants (`gc-grid`, `gc-section`, `input`, `gc-table`, `gc-table-wrap`, `gc-skeleton`), the map classes Leaflet builds at runtime (`map-canvas`, `gc-marker-pin`, `gc-marker-pin--selected`, `gc-marker-label`, `gc-status-chip`, `gc-tax-dot`, the four `leaflet-*` names).
- `frontend/index.html` — the single page: UTF-8, a responsive viewport, `theme-color` `#186040`, title "GeoCorp GIS", the mount element and the module script.
- `frontend/public/manifest.webmanifest` — name "GeoCorp GIS", short name "GeoCorp", description, `start_url` "/", `display` standalone, background `#f5f7f6`, theme `#186040`, one `any`-size SVG icon at `/icon.svg`.
- `frontend/public/sw.js` — the service worker described in 10.6.
- `desktop/src-tauri/tauri.conf.json` — the desktop shell configuration described in 10.7.
- `frontend/tsconfig.json` and its references — strict TypeScript with `noUnusedLocals` and `noUnusedParameters`, which is why an unused import breaks the build.

### 10.3 Ports and processes in the reference deployment

- 8000 — the API (Uvicorn, `app.main:app`, bound to `0.0.0.0`).
- 5173 — the web client (Vite dev server, bound to `0.0.0.0`, proxying `/api`).
- 8765 — optional static tile/POC server (`geocorp_gis/poc/serve_mbtiles.py`), not part of the app.
- 8000 must be reachable only through the web server's proxy or a reverse proxy in production; the API itself has no TLS.

### 10.4 The organization settings document

The Settings screen writes one JSON document, `organizations.settings_json`. It has no schema on the server. **The document is flat**: every control writes one top-level key, and the key names are the same across tabs, so the file is a single dictionary of about sixty values rather than a per-tab nesting. The exact keys, in the order the tabs present them, are:

Organization Information — `orgName`, `orgRegistrationNumber`, `orgType`, `orgCountry`, `orgRegion`, `orgCity`, `orgAddress`, `orgTelephone`, `orgEmail`, `orgWebsite`, `defaultLanguage`, `timeZone`, `dateFormat`, `currency`, `orgDescription`.

User Preferences — `defaultLandingPage`, `preferredLanguage`, `emailOnSync`, `emailOnConflict`.

Map Preferences — `defaultMapStyle`, `defaultZoom`, `defaultMarkerSize`, `coordinateFormat`, `measurementUnits`, `defaultMapPosition`, `defaultMarkerLabels`, `defaultClustering`, `showScaleBar`, `showCursorCoordinates`.

Offline Map Storage — `offlineEnabled`, `automaticCacheManagement`, `offlineAttachments`, `offlineMapStorage`, `offlineStorageLimitMb`.

Synchronization Settings — `automaticSync`, `syncAttachments`, `retryFailedOperations`, `conflictNotifications`, `syncIntervalMinutes`.

Import / Export Settings — `importMaxFileSizeMb`, `exportDefaultFormat`, `detectDuplicatesOnImport`, `validateCoordinatesOnImport`.

Backup Settings — `backupRetentionCount`, `automaticBackups`, `verifyBackups`, `notifyOnBackup`.

Storage Management — `storageQuotaMb`, `warnOnStorageLimit`, `compressAttachments`.

Appearance — `accentColor`, `tableDensity`, `fontSize`, `sidebarCollapsed`, `darkMode`, `systemTheme`.

Language and Regional — `language`, `region`, `numberFormat`, `firstDayOfWeek`.

Text fields store strings (numeric ones store whatever the input holds, as text); toggles store booleans. The screen shows the organization record's own name in the `orgName` field as a fallback when nothing has been saved, so a fresh tenant opens with its real name rather than a blank input. The tab ids used for navigation are `organization`, `preferences`, `users-roles`, `categories`, `statuses`, `markers`, `forms`, `map`, `layers`, `offline`, `sync`, `import-export`, `backup`, `storage`, `appearance`, `language` and `application`.

Merge semantics on `PUT /settings`: the stored document is copied, then a top-level `update` is applied with the incoming object. Every top-level key in the request replaces the stored key outright, whatever its type; keys the request does not mention are preserved. There is no recursive merge anywhere. The same rule governs `settings` inside `PATCH /organizations/{id}`. **IMPLEMENTED**

What reads this document: only the Settings screen itself, plus the taxonomy tabs, which do not read it at all. No other screen consults a settings key, so every value here is stored intent rather than an input to behaviour. This is restated wherever it matters (2.8, 3.21, 14) because a reader could otherwise assume, for example, that changing "Default Map Style" changes the map. **PARTIAL**

### 10.5 Frontend design tokens

Everything visual is expressed through Tailwind tokens extended in `frontend/tailwind.config.js`, so a theme change is one file. **IMPLEMENTED**

Colour scales:
- `brand` 50 to 900, a deep GIS green: 50 `#eef7f1`, 100 `#d8ecdf`, 200 `#b3d9c3`, 300 `#85c0a1`, 400 `#4f9e78`, 500 `#1f7a4d` (primary action), 600 `#186040` (surfaces, active navigation, theme colour), 700 `#124a31`, 800 `#0d3a26`, 900 `#092a1c`.
- `ink` with DEFAULT `#10201a`, `muted` `#4b5f57`, `faint` `#7c8d86` — a cool, low-chroma neutral chosen to sit beside the green.
- `line` DEFAULT `#e3e9e6` and `strong` `#cbd6d1`.
- `surface` DEFAULT `#ffffff`, `subtle` `#f7f9f8`, `muted` `#eff3f1`.
- `accent` 50 `#eef4ff`, 100 `#dbe7fe`, 500 `#2563eb`, 600 `#1d4ed8`, 700 `#1e40af` — used for feedback and for map overlays.

Z-index scale, the only permitted source of stacking values: `map` 0, `map-overlay` 1100, `header` 1200, `drawer` 1300, `modal` 1400, `popover` 1500, `toast` 1600. Leaflet's own chrome occupies 800–1000, which is why every map overlay sits at 1100 or above. Raw arbitrary values are prohibited because the Tailwind version in use silently compiles an unknown `z-[…]` class to `auto`.

Shadows: `card` `0 1px 2px rgba(16,32,26,0.05), 0 1px 3px rgba(16,32,26,0.06)`; `pop` `0 8px 24px rgba(16,32,26,0.14)`; `sheet` `0 12px 40px rgba(16,32,26,0.22)`.

Other tokens: `borderRadius.xl2` 0.875rem; `spacing` extras 4.5 (1.125rem) and 18 (4.5rem); `maxWidth.content` 82rem; `fontSize.2xs` 0.6875rem with a 1rem line height; `transitionDuration.150`; the keyframes and animations `fade-in` and `slide-up`, both 150 ms ease-out; font family a system sans stack with no downloaded font.

### 10.6 Service worker and offline shell

`frontend/public/sw.js` registers three behaviours. **IMPLEMENTED**

- Install: opens the cache `geocorp-shell-v1`, adds the four shell URLs `/`, `/index.html`, `/manifest.webmanifest`, `/icon.svg`, then activates immediately (`skipWaiting`).
- Activate: deletes every cache whose name is not the current shell cache, then claims open clients. A new build therefore replaces the old shell on the next load.
- Fetch: requests whose path starts `/api/` are passed through untouched — API responses are never cached, because the offline data layer is IndexedDB, not HTTP cache. Requests whose path matches `/(tiles|mbtiles)/` or whose host contains `tile.` are served cache-first from `geocorp-tiles-v1`, storing a successful network response. Everything else is network-first with the cached shell as the fallback, which is what makes a reload while offline still boot the app.

Registration happens in `src/pwa.ts`, imported once from the entry module; it skips registration in non-secure contexts and logs rather than throws on failure, so a browser that refuses service workers still runs the app.

### 10.7 Desktop shell configuration

`desktop/src-tauri/tauri.conf.json` declares: product name "GeoCorp GIS", version 1.0.0, identifier `io.geocorp.desktop`; the window titled "GeoCorp GIS" at 1440 by 900 logical pixels, resizable, not maximised; `build.devUrl` `http://127.0.0.1:5173` with `beforeDevCommand` running the frontend dev server on 127.0.0.1 and port 5173; `build.frontendDist` `../../frontend/dist` with `beforeBuildCommand` running `npm run build`; the bundle targeting all platforms with the shell plugin enabled; and the CSP quoted in 1.6, which allows inline styles because the application uses them, permits images from self, data, blob and the OSM tile host, and nothing else. A `Cargo.toml` pins tauri 2 and the shell plugin. The Rust entry point is a main that calls into a lib stub. **IMPLEMENTED as a scaffold; no installer was built**

### 10.8 Runtime seed and demo data

The lifespan hook of the API runs on every start, in this order: create all tables; apply the additive SQLite migrations; create the three storage directories; seed. **IMPLEMENTED**

Seeding is idempotent and creates, only when missing:
- The 34 permission rows, with descriptions derived from the codes.
- The organization "GeoCorp" (slug `geocorp`, description "Headquarters").
- The four roles with their code defaults; the three non-administrator roles are re-synchronised to their defaults on every start.
- The three demo users and their memberships.
- A second organization "Metro" (slug `metro`) with its own administrator, roles and taxonomy, which exists to demonstrate tenant isolation.
- The default category and status taxonomies for each organization: fourteen categories and five statuses (listed in 10.9).
- A sample form "Company Profile" with three sections and twenty fields, and a set of demo companies: the seed module carries a small set and the demo seeder `seed_demo.py` carries the larger catalogue used for the delivered database.

The delivered database state, for reference: **59 active companies across two organizations (49 in GeoCorp, 10 in Metro), 0 archived, 1 form ("Company Profile", published with 3 sections and 20 fields), 2 map datasets, 2 organizations, 21 historical sync operations all in a terminal `applied` state**.

### 10.9 Seeded taxonomy

Fourteen categories, each a name, a colour and an icon name: IT & Software `#2563eb` laptop; Fintech `#7c3aed` banknote; Industrial `#64748b` factory; Energy `#dc2626` zap; Logistics `#0891b2` truck; Pharma `#059669` pill; Food & Beverage `#d97706` coffee; Retail `#db2777` shopping-cart; Culture `#9333ea` landmark; Transport `#0d9488` train; Education `#4f46e5` graduation-cap; Consulting `#0284c7` briefcase; Gaming `#c026d3` gamepad-2; Software & 3D `#2563eb` box.

Five statuses: Active `#16a34a`; Prospect `#2563eb`; On Hold `#d97706`; Inactive `#64748b`; Archived `#94a3b8`.

The palette offered in the taxonomy editor is a fixed set of twelve swatches; the icon list has fifteen entries. Existing colours and icons that are not in the palette still render, because the value is stored as a string and used directly.

### 10.10 Per-user and per-device client state

Keys written by the browser, their storage and their purpose: `geocorp.token` (Web Storage plus the `meta` store of IndexedDB) — the JWT; `geocorp.org` — the active organization id, also mirrored to the cookie `geocorp_org`; `geocorp.user` — the cached user object; `geocorp.permissions` — the cached permission array for the active organization; `geocorp.theme` — `light` or `dark`, read at boot to apply the document class before first paint; the session cookie `geocorp_session` — a client-visible mirror of the token used by the API's cookie fallback; and the IndexedDB stores `companies`, `sync_queue`, `meta`, `forms` and `tiles`. **IMPLEMENTED**

Signing out removes the token, the organization, the user and the permissions from both Web Storage and IndexedDB, and leaves the caches (tiles, shell) in place so the next sign-in is fast. The IndexedDB company store is not cleared on sign-out, so a second user on the same browser starts from the previous user's cached company list until the server list replaces it — bounded by tenant ids in the merge but worth knowing. Recorded in 14.

---

## 11. Security, validation, logging and recovery

### 11.1 Trust boundaries

There are three: the browser and the API; the API and the filesystem; the API and the single external host it contacts. Everything the browser sends is untrusted. Files on disk are written only by the API, never by the browser directly. The external host is trusted only for basemap bytes, which are cached and served back unmodified.

### 11.2 Authentication and session security

- Password hashing: bcrypt over a SHA-256 digest, cost factor 12 (the bcrypt default of the installed build). The pre-hash makes the input a fixed 32 bytes; without it, bcrypt silently ignores everything past 72 bytes, so two different long passwords sharing a 72-byte prefix would verify against the same hash. **IMPLEMENTED**
- Token: HS256 JWT, three claims, twelve-hour default lifetime, signed with `JWT_SECRET`. **IMPLEMENTED**
- Revocation: none. A token is valid until it expires. Deactivating a user takes effect on the next request because `get_current_user` reloads the user row and rejects an inactive one; a password change (there is no endpoint) or a forced sign-out of all devices is not possible. **PARTIAL** — recorded in 14.
- Cookie: `HttpOnly`, `SameSite=Lax`, `Path=/`, no `Secure` flag in the delivered configuration, which means an HTTPS deployment must set it in a proxy or in code. **PARTIAL**
- Token in the URL: the `?token=` channel exists for proxies that strip headers and cookie access, and it has the classic drawback that tokens appear in server logs, `Referer` headers and browser history. The code documents this as a known trade-off and recommends signed short-lived URLs or cookie-only sessions for production. **KNOWN RISK**
- Brute force: there is no login rate limit, no lockout and no captcha. **UNAVAILABLE** in this build; a reverse-proxy rate limit is the recommended mitigation.
- Password policy: none beyond non-empty. The seeded passwords are weak by design and the demo accounts are one click away on the sign-in screen, which must be removed or the accounts deleted before any public deployment. **KNOWN RISK**

### 11.3 Authorization

Enforcement is centralized in `require_permission`, which every business route uses, and tenancy is verified on the same dependency chain, so a route cannot accidentally omit the membership check without omitting the permission check too. The object-level checks in each handler compare `organization_id` before reading or writing, which closes the cross-tenant id-enumeration gap that a plain tenant filter on the list endpoints would leave. **IMPLEMENTED**

Two gaps are documented rather than fixed: field-level operations fall back to the plural permissions (5.4), and the interactive `PATCH` has no precondition, so two authorized editors can overwrite each other. Neither is a privilege escalation.

### 11.4 Data protection at rest and in transit

- At rest: the SQLite file and the storage tree are plain files with the process user's permissions. Attachment content is not encrypted. Documentation of a sensitive-data classification is out of scope; nothing in the schema is designed to hold secrets beyond password hashes. **PARTIAL**
- In transit: the reference deployment serves plain HTTP on both ports. TLS is a reverse-proxy concern; nothing in the code enables or requires it. **PARTIAL / deployment responsibility**
- Secrets in the repository: `JWT_SECRET` defaults to a known string, and the demo credentials are in the source and on the login screen. Both are acceptable for a demonstration build and unacceptable for production; 14 treats removing them as a prerequisite. **KNOWN RISK**
- Backups: an archive contains the whole database, including password hashes. The download endpoint is permissioned, but the files sit on disk readable by the service account. **PARTIAL**

### 11.5 Validation layers, summarised

Three layers exist and each has a defined job. Client validation protects the user from avoidable round trips and gives immediate messages (6.2). Schema validation protects the database from type and shape errors (Pydantic, 422). Handler validation enforces business rules the schema cannot express (coordinate ranges, the email shape, duplicate slugs, in-use taxonomy items, permission codes). A rule stated in only one layer is a gap: for example, the client requires a company name, and so does the schema, but neither rejects a whitespace-only name (9.6).

File uploads are validated by declared content type and by size; content is not sniffed beyond the importer's format detection. An upload whose bytes do not match its declared type is stored as declared. **PARTIAL**

### 11.6 Logging

- The application logs through Python's standard logging to standard output, which Uvicorn collects. Request lines are Uvicorn's default access log. Application log statements exist in three places: the tile proxy (a warning for a failed fetch, a warning for a non-200 upstream status), the diagnostics endpoint (a warning carrying the client report), and the startup path indirectly through SQLAlchemy's error reporting. **IMPLEMENTED**
- There is no structured logging, no correlation id, no log level configuration beyond the default, and no log rotation in the application. **PARTIAL**
- The audit log in the database is the business-level record and is not a substitute for operational logs: it records what changed, who changed it and when, but not request latencies, errors or read access. **IMPLEMENTED**
- Sensitive values in logs: a request that uses `?token=` will have its token in the access log. This is a direct consequence of the query-authentication fallback and is stated as a risk in 11.2.

### 11.7 Audit trail in detail

The `audit(...)` helper writes one row per action with the organization, the acting user id and email, a dotted action verb, the entity type and id, a JSON detail object and a timestamp. Actions recorded today, exhaustively (sign-in is deliberately absent — it is not audited, which is a gap named in 14.3): `organization.create`, `organization.update`, `organization.delete`, `user.create`, `user.update`, `user.remove`, `role.create`, `role.update`, `role.archive`, `role.duplicate`, `settings.update`, `form.create`, `form.update`, `form.publish`, `form.duplicate`, `form.archive`, `company.create`, `company.update`, `company.archive`, `company.restore`, `company.permanent_delete`, `company.bulk_archive`, `company.bulk_restore`, `company.bulk_delete`, `category.create`, `category.update`, `category.archive`, `category.restore`, `category.delete`, `category.reorder`, and the status equivalents, `mapdataset.create`, `mapdataset.upload`, `mapdataset.update`, `mapdataset.delete`, `mapdataset.geojson`, `attachment.upload`, `import.execute`, `company.export`, `backup.create`, `backup.restore`, `sync.push`, `sync.retry`, `sync.conflict.resolve`. **IMPLEMENTED**

What is not audited: reads of any kind, sign-in and sign-out, failed attempts, permission denials, saved-filter changes, notification reads, and settings reads. A security review should treat sign-in success and failure as the most important missing rows. **PARTIAL**

### 11.8 Recovery scenarios

- **Corrupted SQLite file mid-write.** SQLite's journal mode recovers automatically on the next open unless the file itself is damaged; a damaged file is restored from the latest backup by an operator (13.5). **IMPLEMENTED (SQLite default journal)**
- **Accidental permanent delete of a company.** Not recoverable through the interface; recoverable from a backup archive or by re-importing an export. The archive (soft delete) is the safe path and is the default action everywhere except the Recycle Bin. **PARTIAL**
- **Accidental archive.** Restore from the Recycle Bin in one action. **IMPLEMENTED**
- **Mis-published form.** Publishing created an immutable version; the draft can be corrected and published again, and records linked to the older version keep rendering it. There is no "roll back the active version" action, so the correction is a new publish. **IMPLEMENTED by design**
- **Deleted taxonomy item.** Refused while in use; once deleted, the companies that carried the name keep the string, appear with the fallback colour, and can be re-pointed by re-creating the category with the same name. **IMPLEMENTED**
- **Lost browser data.** Everything on the server is unaffected; the browser re-downloads on the next sign-in. Unsynced queued operations are lost with the IndexedDB store, which is the one genuine data-loss path in the application. **KNOWN RISK**
- **Lost `JWT_SECRET`.** All sessions become invalid; users sign in again. Changing the secret is the supported way to force a global sign-out. **IMPLEMENTED (by consequence)**
- **Storage directory deleted.** Attachment downloads 404, map packs fail with "Dataset not found", and backups listed in the database are gone. Nothing recreates the files; `ensure_storage_dirs` recreates only the empty directories at start. **PARTIAL**
- **Server restart.** Idempotent seeding and additive migrations run; in-flight requests fail; the client's retry hook recovers a screen that was mid-load. **IMPLEMENTED**

### 11.9 Privacy posture

The system stores personal data in three places: user accounts (email, display name), audit rows (the actor's email), and company contact fields (contact person, telephone, email). There is no data-subject export or erasure endpoint; erasure means deleting the user row or the company row by hand. There is no cookie consent surface, because the only cookies are strictly functional (session and organization). No third-party script, font, analytics or tracking pixel is loaded anywhere; the single outbound request is the basemap tile proxy, which discloses the tiles being viewed to the OSM tile servers when they are not cached. **PARTIAL**

---
## 12. Responsive design and screen-size behaviour

### 12.1 The breakpoint contract

The application uses Tailwind's default breakpoints, unmodified: `sm` 640 px, `md` 768 px, `lg` 1024 px, `xl` 1280 px, `2xl` 1536 px. Every layout decision is expressed at one of these thresholds; there are no custom breakpoints and no JavaScript viewport checks, so behaviour is a pure function of the viewport width and is reproducible. The page container caps at 82rem (1312 px) and centres, so a very wide monitor shows margins rather than stretched cards. **IMPLEMENTED**

The four reference viewports used by the automated responsive audit (`verification/responsive_audit.spec.mts`), and the device classes they represent: **390 × 844** (a modern phone, portrait), **768 × 1024** (a tablet, portrait), **1280 × 800** (a laptop), **1600 × 1000** (a desktop monitor). Sixteen routes are audited at all four sizes — 64 checks — and all 64 pass. The audited routes are `/`, `/map`, `/companies`, `/categories`, `/forms`, `/form-builder`, `/map-data`, `/import-export`, `/sync`, `/users`, `/backup`, `/audit`, `/archive`, `/notifications`, `/settings`, `/help`. Company detail, the sign-in screen and the `/data` alias are not in the audit list and were checked by hand. **IMPLEMENTED**

What the audit asserts, for each route and size: the document does not scroll horizontally; no visible element inside the header, the main region, the navigation or a dialog extends past the right viewport edge — except elements inside a container that is deliberately scrollable, which are exempt because the container clips them; the mobile quick-navigation button is present at 390 px and the sidebar is present at the other widths; on the phone viewport, every interactive element reaches at least 36 CSS pixels in height and width, with three documented exemptions — links that sit inside a paragraph, list item or table cell (prose links), and native checkboxes and radios whose padded label is the real target. Last, content is not clipped by a fixed-height container. The 36-pixel rule is the reason several bare text buttons and links carry `min-h-[2.25rem]`: a plain `<button>` with small text measured under the threshold and was raised rather than exempted. **IMPLEMENTED**

### 12.2 Navigation across sizes

- Below `md` (768 px): the sidebar is absent; the header shows a hamburger that opens the mobile drawer (18rem wide, capped at 85 percent of the viewport). A floating round quick-navigation button, 3rem across, labelled "Quick navigation", sits 1rem from the right and 4rem from the bottom. The audit's navigation check looks for the hamburger in the header, which is the element with the accessible label "Open navigation". The header itself shows only the hamburger, the two brand lines, the theme switch, the bell and the profile menu; the organization switcher appears when there is more than one membership and truncates the name to 10rem; the global search input collapses and the online pill and last-sync text are hidden. **IMPLEMENTED**
- From `md`: the sidebar appears at 15rem and the hamburger disappears; the global search input appears in the header; the online pill appears. **IMPLEMENTED**
- From `lg`: the last-sync text appears in the header; the map's right-hand details panel can be shown alongside the map; two- and three-column page layouts unlock. **IMPLEMENTED**
- The sidebar can be collapsed to 4rem by its header button at any width where it exists; the collapsed state shows icons with native tooltips and hides the footer, and the navigation list scrolls independently of the footer. **IMPLEMENTED**

### 12.3 Page-level layouts

- Dashboard: statistics one column below `sm`, two at `sm`, four at `lg`. The category and recent lists sit in two columns from `lg`. Quick actions two columns, three at `sm`, six at `lg`. **IMPLEMENTED**
- Companies: the filter bar wraps; from `lg` the search field takes a wide basis and the four selects and the checkbox sit on the same row. The table is wrapped in a horizontally scrolling container so a narrow viewport scrolls the table rather than the page. The bulk action bar wraps to two rows below `sm`. **IMPLEMENTED**
- Company detail: one column below `lg`, two at `lg` (core details left, form right). The action button row wraps below `sm`, where the destructive action moves to its own line. **IMPLEMENTED**
- Map: below `md` the map fills the content area with no list and no details panel; the filter stack collapses behind "Filters & list" and the header keeps the engine and style selects stacked if needed, with the primary action's label shortened to "Add". From `md` the company list column appears when toggled; from `lg` the details panel appears beside the map. The map canvas itself has a minimum height so it never collapses, and a fullscreen control that works at any size. **IMPLEMENTED**
- Form Builder: three columns from `lg` (library, canvas, properties); below that a single column in the order library, canvas, properties, so the palette is reachable before the properties. **IMPLEMENTED**
- Import/Export: the step labels collapse to circles below `sm`; the mapping table and the validation summary stack below `lg`. Preview tables scroll horizontally. **IMPLEMENTED**
- Users: the members table scrolls horizontally on narrow screens; the role editor modal is full-height with an internal scroll. **IMPLEMENTED**
- Settings: the seventeen-tab strip scrolls horizontally at every width with its scrollbar hidden and the active tab auto-scrolled into view; the form grids are three columns at `lg`, two at `sm`, one below. **IMPLEMENTED**
- Backup, Audit, Archive, Notifications, Sync: each is a single card or a pair of stacked cards with a table that scrolls horizontally. **IMPLEMENTED**

### 12.4 Component-level responsive behaviour

- Modals: below `sm` they are bottom sheets that rise from the bottom of the screen at full width with rounded top corners; from `sm` they are centred dialogs with a maximum width per use (sm, lg, 2xl or 3xl). Body scrolls internally; the footer is sticky so the primary action is always reachable. **IMPLEMENTED**
- Drawers: slide from the left, full height, 18rem wide maximum 85 percent of the viewport. **IMPLEMENTED**
- Toasts: bottom-centred and full width minus margins below `sm`; bottom-right and 24rem wide from `sm`. **IMPLEMENTED**
- Tables: every tabular screen wraps its table in a container with horizontal overflow and a border, so a table never widens the page. The companies table additionally hides nothing at narrow widths; it scrolls. **IMPLEMENTED**
- Popovers (the bell, the profile, the organization menu): anchored right, maximum 20rem, and clamped inside the viewport. **IMPLEMENTED**
- Touch targets: all icon buttons are 2.25rem square by class; the mobile quick-navigation button is 3rem; the map's floating controls are at least 2.25rem; the taxonomy colour swatches are 2rem with padding that brings their hit area to the threshold. **IMPLEMENTED**

### 12.5 Behaviour that changes with size, and behaviour that does not

Changes: which navigation exists, how many columns a grid has, whether the map's list and detail panels are shown, whether the filter stack is collapsed, whether step labels are words or numbers, how a modal presents, how wide a toast is.

Does not change: the set of fields a form collects, the validation rules, the data loaded, the permissions required, the keyboard shortcuts, the deep-link behaviour, the map's default view and marker sizes, or any server-side rule. A user on a phone and a user on a desktop see the same records and the same errors; only the arrangement differs. This is deliberate: the responsive layer is CSS-only, so there is no second application to maintain and no screen that silently drops a capability at a narrow width. **IMPLEMENTED**

The one informational difference is the map's readout and details panel, which are Leaflet-engine overlays shown only when the width allows; on a phone the same information is reachable through the popup and the company detail page. **IMPLEMENTED**

### 12.6 Known responsive limitations

- The map canvas at very small heights (a landscape phone, under 400 px tall) leaves little room for the filter stack; it scrolls within the stack and the map remains usable, but the list is not reachable. **PARTIAL**
- The audit table has six columns and scrolls horizontally on a phone; reading a details payload requires horizontal scrolling. **PARTIAL**
- The form builder on a phone is usable but slow, because the library, the canvas and the properties are stacked and a designer must scroll between them. Mobile design of forms is **PLANNED** as a dedicated two-pane layout. **PARTIAL**
- Print styling: nothing is defined. Printing a page produces the browser's rendering of the app shell. **UNAVAILABLE**

---
## 13. Installation, deployment, build and maintenance

### 13.1 Prerequisites

- Python 3.11 or newer (the delivered environment runs 3.13.18). The code uses `str | None` union syntax and `from __future__ import annotations` in the modules that need it. **IMPLEMENTED**
- Node.js 20 or newer, with npm. Node 22 is not required and Vite 5 was chosen precisely so Node 20 works. **IMPLEMENTED**
- A modern browser with IndexedDB, Cache Storage and (for the MapLibre engine) WebGL. **IMPLEMENTED**
- Optional: PostgreSQL 15 or newer with PostGIS 3 for the production database path. **PARTIAL** (untested end to end in the build environment).
- Optional: the Rust toolchain and platform packaging tools for the desktop shell. **UNAVAILABLE in the delivered environment.**

### 13.2 First installation, from nothing

1. Obtain the repository. The relevant roots are `geocorp/backend`, `geocorp/frontend`, `geocorp/verification` and `geocorp/desktop`.
2. Backend environment. From `geocorp/backend`, create a virtual environment and install the pinned dependencies: `python3 -m venv .venv` then `.venv/bin/pip install -r requirements.txt`. Activate it or call every subsequent command through `.venv/bin/python`. **IMPLEMENTED**
3. Backend configuration. Optionally create `.env` in `geocorp/backend` with any of the settings from 10.1; the defaults are enough for a local run and produce `app.db`, `storage/uploads`, `storage/backups` and `storage/maps` inside the backend directory.
4. Start the API: `.venv/bin/python -m uvicorn app.main:app --host 0.0.0.0 --port 8000`. On the first start the lifespan hook creates the schema, applies additive migrations, creates the storage directories, seeds permissions, the two organizations, the four roles, the four users, the taxonomies and the sample form. Expect the log line "Application startup complete." **IMPLEMENTED**
5. Verify the API: `curl http://127.0.0.1:8000/health` answers `{"status":"ok","service":"geocorp-gis-api"}` and `curl http://127.0.0.1:8000/openapi.json` returns a document with 96 operations. **IMPLEMENTED**
6. Frontend environment: from `geocorp/frontend`, `npm install`.
7. Start the client: `npm run dev`. Vite serves on `0.0.0.0:5173` and proxies `/api` to `127.0.0.1:8000`. Open `http://localhost:5173`. **IMPLEMENTED**
8. Sign in with `admin@geocorp.io` / `admin123`. The dashboard should report the seeded record counts. **IMPLEMENTED**

The order matters in one respect: the frontend proxies to port 8000, so the API must be running before any screen can load data; the client itself starts and renders the sign-in screen without it, because sign-in is the only screen that reports a clean connection error.

### 13.3 Optional demonstration data

- `backend/app/seed_demo.py` — the demo seeder. `python -m app.seed_demo` (from `geocorp/backend` with the virtual environment active) adds the company catalogue used for the delivered screenshots. `python -m app.seed_demo --reset-demo` first deletes the demo companies and then recreates them; it does **not** delete taxonomy, forms or users. **IMPLEMENTED**
- `backend/scripts/clean_demo_db.py` — removes demo companies created by the seeder. **IMPLEMENTED**
- `backend/scripts/clean_test_records.py` — removes records whose names match the test fixtures. Run it with `PYTHONPATH=.` from `geocorp/backend`, otherwise the `app` package is not importable. It reported "removed 10 test record(s)" in the verification run. **IMPLEMENTED**
- `geocorp_gis/poc/` — a standalone MBTiles generator and server used for the offline-tile proof of concept, plus its README. Not part of the application; it exists so a reviewer can produce a tile pack without a commercial source. **IMPLEMENTED (tooling)**
- `geocorp_gis/tools/` — packaging helpers, including the script that builds the delivery ZIP. **IMPLEMENTED (tooling)**

### 13.4 Production build

- Frontend: `npm run build` runs `tsc -b` first (so a type error fails the build) and then `vite build`, emitting `dist/` with hashed asset names. Serve `dist/` from any static file server and add the same `/api` proxy rule the dev server uses, or serve it from the API origin behind a reverse proxy. Because the app uses browser history routing, the static server must return `index.html` for any path that is not a file — otherwise a reload on `/companies` returns 404. **IMPLEMENTED**
- Backend: run Uvicorn under a process supervisor, ideally with multiple workers: `.venv/bin/python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4`. With more than one worker each process runs the lifespan hook, and seeding is idempotent, so concurrent starts are safe but produce duplicated work; with SQLite, multiple workers on one file are safe for reads and serialize writes. For anything beyond a demonstration, use PostgreSQL with several workers. **IMPLEMENTED (single worker verified; multi-worker by configuration)**
- Reverse proxy: terminate TLS, forward `/` to the static assets and `/api` to port 8000, set an upload body limit of at least 30 MB so a 25 MB upload plus multipart overhead is not rejected, and add a login rate limit as the code has none. **DEPLOYMENT RESPONSIBILITY**
- Desktop: `npm run build` in the frontend, then `npm run tauri build` in `geocorp/desktop` (the Tauri CLI must be installed; the bundle targets "all"). The built binary loads `frontend/dist` and talks to whatever API origin the configuration and the built frontend point at. **PARTIAL** — the configuration is complete, no installer was produced.

### 13.5 Operations runbook

- **Start / stop.** Start as in 13.2. Stop with an interrupt to the Uvicorn process; there is no graceful drain configuration beyond Uvicorn's default, so an in-flight request may fail. The delivered build runs without `--reload`, so any backend code change requires a stop and a start.
- **Logs.** Uvicorn writes access and error logs to standard output. In a supervised deployment, capture that stream. There is no log file inside the application.
- **Health check.** `GET /health` touches no database, so it proves the process is up but not that the database is readable. A database probe should call `GET /openapi.json` or an authenticated endpoint; the recommended check is `/health` for liveness and a sign-in attempt with a dedicated account for readiness.
- **Schema change.** Add the column to the model, add a tuple to `ADDED_COLUMNS` in `app/database.py` for SQLite, and apply the equivalent `ALTER TABLE` by hand on PostgreSQL. There is no migration framework, no version table and no down migration. **PARTIAL** — recorded in 14.
- **Backup, by hand.** Stop the API, copy `app.db` (or take a `pg_dump`) and the `storage/` tree, restart. This is the reliable procedure; the in-app backup produces the same contents as a ZIP and is the supported convenience path. **IMPLEMENTED**
- **Restore, by hand.** Stop the API, replace `app.db` with the file from the archive (the entry is named `app.db`) and restore the `uploads/` and `maps/` directories into `storage/uploads/<org>/` and `storage/maps/<org>/`, restart. This is the only way to actually restore data, because the in-app restore endpoint does not replace anything (2.7, 8.13). **IMPLEMENTED procedure; in-app restore PARTIAL**
- **Clearing the tile cache.** Delete the directory reported by `GET /api/v1/tiles/osm/cache` under `directory`, or the path in `GEOCORP_TILE_CACHE`. The proxy recreates it on demand. **IMPLEMENTED**
- **Rotating the JWT secret.** Change `JWT_SECRET` and restart; every session ends and users sign in again. **IMPLEMENTED**
- **Adding an organization for a real customer.** Use `POST /api/v1/organizations` while signed in as an administrator of an existing organization; the new tenant receives its own baseline roles, taxonomy and administrator membership, and the caller is not automatically added to it as a member unless they are the creator — the creator becomes its administrator. **IMPLEMENTED**
- **Retention.** Nothing prunes backups, the tile cache, audit rows, sync operations or record versions. The settings screen stores a backup-retention number that nothing reads. Retention is an operator task. **PARTIAL**

### 13.6 Verification and test suites

The delivered build is verified by two suites, both runnable from a clean workspace. **IMPLEMENTED**

Backend, from `geocorp/backend` with the virtual environment active: `.venv/bin/python -m pytest -q`. The suite is thirteen files — twelve test modules plus the shared fixtures in `conftest.py` — and **73 test functions, all passing** at the time of writing (69 before this build added four sync-lifecycle tests). The modules are `test_auth`, `test_rbac`, `test_forms_companies`, `test_categories`, `test_import_export`, `test_import_parsers`, `test_sync`, `test_sync_lifecycle`, `test_admin_features`, `test_archive_forms`, `test_tiles` and `test_postgres_path`. The tests run against an isolated SQLite database per session and override the database dependency, so they neither read nor write `app.db`. **IMPLEMENTED**

Browser, from `geocorp/verification`: `npm install` once, then `npm run test:ui` for all thirteen suites or an individual script for one. The suites are `login_flow`, `app_flow`, `offline_browser`, `data_and_map`, `sample_data`, `taxonomy`, `screens`, `mobile_offline`, `map_spec`, `session_storage`, `hostile_storage`, `proxy_header_strip` and `responsive_audit`. All thirteen pass against the delivered build (13 of 13, exit code 0). The map suite additionally prints "INTERACTIVE MAP SPECIFICATION PASSED" after sixteen interactive steps including the deep-link case. The responsive audit prints 64 of 64. **IMPLEMENTED**

Screenshot capture: `npm run shots` drives the browser through a fixed list of screens and writes PNG files into `verification/shots/`. The delivered set was converted to WebP at quality 88 and 1280 px wide into `verification/shots/delivery/`. **IMPLEMENTED**

Commands the suite expects, which are also the sanity checks a maintainer should run after any change: `npx tsc -b` in the frontend expecting zero errors; `npm run build` expecting a successful bundle; `pytest -q` expecting all green; `npm run test:ui` expecting thirteen passes.

Two operational cautions that the suite itself taught. First, the suites leave records behind: in a full run they added fourteen companies, four extra forms and two overlay datasets, and `backend/scripts/clean_test_records.py` removed exactly the companies it recognises ("removed 20 test record(s)" in the verification run) while the forms and datasets named `UI Test Form`, `Untitled form` and `Verification Overlay` needed removing by hand. Always re-check the record counts after a full run before treating the database as the documented baseline. Second, the browser suites must be launched from `geocorp/verification`, because they import `playwright` from that folder's `node_modules`; a copy of a script run from elsewhere fails with a module-not-found error.

### 13.7 Delivering the package

The delivery archive is built with a helper script that walks the four source roots, excludes dependency and build directories (`node_modules`, `.venv`, `__pycache__`, `dist`, `build`), excludes every `*.db` file so no seeded database ships, converts screenshots to WebP, and writes a ZIP. The current archive contains the documentation set, the two applications, the verification suites and their screenshots, the desktop scaffold, the proof-of-concept tools and this document. The archive's integrity is checked by listing its members and counting them. **IMPLEMENTED (tooling)**

### 13.8 Maintenance expectations

- Dependency updates: the pins are exact for Python and caret-ranged for Node. A Python update should be re-tested with `pytest -q`; a Node update with `npx tsc -b`, `npm run build` and the browser suites. The one dependency with a known version trap is Vite: 5.x is deliberate, and 8.x requires Node 22 or newer.
- Data model changes need both the model edit and the `ADDED_COLUMNS` entry; forgetting the second leaves existing SQLite databases missing the column and every read of that table failing.
- The seed module re-applies the three baseline role definitions on every start. Editing a baseline role's permissions by hand in the database is therefore futile; change the constant in `app/seed.py` instead, or create a custom role.
- The service worker cache name is versioned (`geocorp-shell-v1`). A change to the shell that must reach existing users requires bumping that name, because the activate handler deletes every cache whose name is not current. Forgetting the bump leaves an old shell served from cache.

---

## 14. Known limitations, defects and future considerations

This section is the honest inventory. Every item names what is wrong or missing, where it can be observed, and what it would take to fix. Items are grouped, and each carries a severity in the maintainer's sense rather than a project-management sense.

### 14.1 Functional defects observed in this build

**Resolved during this build** (kept here so a reader of an earlier package can tell the difference):

1. `GET /api/v1/archive/forms` answered 500 whenever a form had never been given a draft schema. Fixed by counting archived fields in the form's draft schema with a fallback to the active version's schema. Covered by three tests.
2. Archiving a field through `POST /forms/{id}/fields/{key}/archive` returned success but changed nothing, because the handler mutated the JSON document in place and SQLAlchemy does not track in-place mutation of a JSON column. Fixed by deep-copying the schema and reassigning it. Covered by a test.
3. The map deep link `/map?companies=<ids>` was documented but did nothing. Now implemented: a single id centres at zoom 14 with the popup and panel open; several ids fit their bounds with 20 percent padding; the action runs once per distinct id set. Covered by the map suite.
4. The "Bulk Archive" button on the Companies screen called the permanent bulk-delete endpoint, so what the interface called archiving destroyed records. Now calls `bulk-archive`. Verified end to end.
5. Every sync operation was left at status `pending` for ever, so the Sync Centre's "pending/failed" badge and the dashboard's "Pending sync" statistic could never clear, and the record detail page reported "Pending Sync" permanently. Now each operation is advanced to `applied`, `conflict` or `failed` in the same transaction. Covered by four new tests.
6. The retry endpoint replayed operations that carried no payload, so a retried update marked itself applied and discarded the change. Operations now store their payload and base version and the replay applies them with the same conflict rules as a live push. Covered by a test.

**Still open** (each is a real, reproducible defect rather than a design choice):

7. **The Companies screen's "Export" button ignores filters and always exports CSV.** Severity: low. Fix: pass the screen's filter state to `exportCompanies` and use the chosen format.
8. **The company detail page does not render its attachments** even though it loads them; the map panel is the only place to see them.
9. **The import completion panel reports a "failed" count that the server never sends**, so it always reads zero. Severity: cosmetic but misleading. Fix: either add a `failed` counter to the import response or remove the field.
10. **`POST /api/v1/map-datasets/{id}/geojson` expects a wrapper object** `{"geojson": …, "bounds": …}` and silently stores `{}` for a bare GeoJSON document. Severity: medium for API consumers. Fix: accept both shapes.
11. **The MBTiles tile endpoint has no authentication and no tenant check** — its sibling metadata endpoint does require `maps.manage`. The tile endpoint is open by design for offline rendering, and the code says so; it should be scoped by organization and a short-lived token before any shared deployment. The same is true of the GeoJSON overlay read endpoint, which is open outright.
12. **Nothing pushes queued offline operations automatically**, although the Sync Centre's offline banner says they "will push automatically on reconnect" and the settings screen offers an interval. Severity: medium — a user may believe a change is safe when it is only local. Fix: a timer plus an `online` listener calling `flushQueue`, with the interval read from settings; or change the copy.
13. **The in-app restore does not restore.** It validates and audits, and the interface announces "Restored from …". Severity: high if relied upon. Fix: a restore worker that swaps the database and storage tree under a maintenance lock, or a UI that states plainly that the archive was verified but not applied.
14. **Notifications can never appear**; the producer helper is never called. Severity: low (no screen promises them beyond an empty list). Fix: call `notify()` from sync completion, conflict creation, import completion and backup completion.
15. **Form "Restore" sets the status to `published` without publishing a version**, so a form archived before its first publish returns to a state labelled published with no active version. Severity: low. Fix: restore to `draft` when `active_version` is zero.
16. **An unused shortcut is documented in a code comment** ("n" for a new company) but only "/" is wired. Severity: trivial. Fix: implement it or delete the comment; this document records the truth.
17. **The field-archive endpoint accepts an archive reason and discards it**, so the intent to record why a field was retired is not kept anywhere. Severity: low. Fix: write `archive_reason` and `archived_at` onto the field object in the same deep-copied schema.
18. **`GET /forms/{id}/fields` reads the draft, not the published versions**, despite the presence of normalized `form_fields` rows for exactly that purpose. Severity: low (the archive screen uses the draft on purpose) but the endpoint name and the table both suggest otherwise. Fix: either publish a version-scoped variant or rename the endpoint.
19. **The archive-forms endpoint returns every form, archived or not**, so the Recycle Bin's Forms tab is an inventory rather than an archive list. Severity: low, but confusing in an audit. Fix: filter on `status == "archived"` or rename the tab.
20. **A backup archive contains the whole database and every tenant's stored files**, not just the requesting organization's. Severity: high if tenants do not trust each other. Fix: export per-tenant rows and per-tenant directories, or document the archive as an instance-level asset with a permission that says so.
21. **Backup verification does not recompute the database checksum**, so it proves the archive opens and the manifest parses, not that the database inside matches the recorded digest. Severity: medium. Fix: hash the `app.db` member and compare it with `manifest.checksum`.
22. **A full verification run leaves test records in the database** — fourteen companies, four forms named "UI Test Form" and "Untitled form", and two "Verification Overlay" datasets in the run recorded in section 15. Severity: low, but it corrupts the demo baseline. Fix: have each suite clean up after itself, or run the suites against a throwaway database file supplied through `DATABASE_URL`.

23. **`form_id` on a company is stored without validation** — any string is accepted on create and patch, including the id of a form in another tenant or of no form at all, verified against the running server (a company created with `form_id` "does-not-exist" answered 200). A company can then be linked to a form that does not exist, and the detail screen renders an empty form section. Severity: low, because the interface only offers real forms from a picker, so only direct API clients are affected; it nevertheless breaks the referential intent of the field. Fix: answer 404 "Form not found" when the id is not a form of the same organization, which is exactly what the forms endpoints already do.
24. **The notification feed is tenant-wide while mark-all-read is per user** — `GET /notifications` ignores the `user_id` column and returns every notification of the organization, whereas `POST /notifications/read-all` only updates rows belonging to the caller, and the list's `updated` response is a boolean `true` rather than a count. Dormant today because nothing produces notifications, but it will leak across users the moment a producer is added. Severity: low now, medium when notifications are switched on. Fix: filter the list by user as well, and return the updated row count.

### 14.2 Partially implemented capabilities

25. **Settings are stored, not applied.** Of seventeen tabs, only the three taxonomy tabs change behaviour. Every other key is inert. Severity: medium for expectations. Fix: read the relevant keys where the constant lives — map defaults in the map page, offline limits in the tile cache, sync interval in the scheduler, appearance in the shell.
26. **Field types beyond the common ten are cosmetic.** The four media types store a string but upload nothing; `autonumber` and `uuid` do not generate; `signature` has no canvas; `relationship` and `reference` store text; the four organizational lookups do not query their tables. Severity: medium. Fix: implement per type, starting with the media four, which need only to call the existing attachment endpoint.
27. **Formula values are computed, never stored**, so an export or an API consumer sees no formula value. Severity: low. Fix: compute on save into `custom_fields_json`.
28. **Attachment management exists only in the map details panel** (defect 8 restated as a coverage statement).
29. **The audit screen has no filters, date range or pagination**, and the API accepts only a `limit`. Severity: low at current volume. Fix: query parameters on the endpoint and controls on the screen.
30. **Dark mode** changes only the surfaces that declare dark variants. Severity: cosmetic.
31. **Language and regional preferences** are stored; there is no translation layer and one locale. Severity: cosmetic.
32. **The desktop shell** is configured but no installer was built. Severity: low, stated plainly.
33. **PostgreSQL / PostGIS support** exists in code — schema portability, a migration CLI, geometry column creation and a validation command — but was not exercised against a live server. Severity: medium for a production rollout. Fix: stand up PG 15 with PostGIS 3, run `python -m app.postgres migrate --sqlite app.db`, run the test suite against it, and fix what surfaces.
34. **Drag and drop in the form builder moves a field only within its own section**; cross-section drag is not supported. Severity: low. Fix: a drop target on each section header.
35. **The company detail page and the map panel are the only two custom-field editors**, and neither offers a form picker on the record itself beyond the modal. Severity: low.

### 14.3 Architectural and operational limitations

36. **No server-side pagination or search.** Every company list is loaded whole. Severity: high beyond a few thousand records. Fix: `limit`/`offset` and a `q` filter on `GET /companies`, then client changes on four screens.
37. **No interactive optimistic concurrency.** `PATCH` overwrites; only the sync path compares versions. Severity: medium for multi-user editing. Fix: accept an `If-Match`-style version precondition and answer 409 with the current record.
38. **Concurrent publishes can reuse a version number.** Severity: low. Fix: a unique constraint on (`form_id`, `version`) and a retry on conflict.
39. **No migrations framework.** Additive columns only; no renaming, no type change, no rollback. Severity: medium for long-term maintenance. Fix: introduce Alembic.
40. **Bulk writes are not atomic.** A failure part-way through a bulk operation leaves the earlier rows committed. Severity: low. Fix: wrap each bulk handler in a single transaction with rollback on error.
41. **Permanent deletion does not cascade.** Attachment rows and files, conflicts and record versions survive a company's deletion. Severity: low; the files accumulate. Fix: delete dependants in the same handler and remove the blobs.
42. **File names are used unsanitised in storage paths.** A crafted upload name could traverse directories for an authenticated user with the upload permission. Severity: medium if untrusted users can upload. Fix: `os.path.basename` plus a generated name, keeping the original for display.
43. **The tile cache is never pruned** and has no size cap. Severity: low but grows without bound.
44. **No login rate limit, lockout, MFA or password reset.** Severity: high for a public deployment. Fix: proxy-level rate limiting first, then an MFA design.
45. **No token revocation.** A stolen token is valid for up to twelve hours. Severity: medium. Fix: a token version per user checked on each request.
46. **The audit trail omits sign-in, sign-out, failures and denials**, which are the events a security review looks for first. Severity: medium. Fix: write those rows from the auth and permission paths.
47. **No structured logging, correlation ids or log retention.** Severity: low for a demonstration, medium in production.
48. **The demo credentials are printed on the sign-in screen and the JWT secret has an insecure default.** Severity: must-fix before any shared deployment. Fix: environment-provided secret, a seed flag that controls whether demo accounts are listed, and a first-run password change.
49. **The IndexedDB company store is not cleared on sign-out**, so a second user on a shared browser sees the previous user's cached rows until the server list replaces them. Severity: medium on shared devices. Fix: clear the `companies` store and `forms` store on sign-out.
50. **Unsynced queued operations live only in the browser.** Clearing site data loses them with no warning. Severity: medium. Fix: a warning before clearing, plus a "pending changes" export.
51. **Eight permission codes — `fields.create`, `fields.edit`, `fields.remove`, `maps.delete`, `maps.download`, `settings.audit.view`, `settings.map.manage` and `settings.sync.manage` — are listed in the role editor, are assignable, and enforce nothing, because no route requires them.** Severity: low (they cannot grant anything the route does not already check) but confusing. Fix: either wire them to routes or remove them from the editor and the permission list.
52. **CORS allows credentials and a fixed origin list; the API itself has no TLS and no host checking.** Severity: deployment responsibility, but worth stating.
53. **The proof-of-concept tile server and the OSM proxy both hit community tile servers** if pointed there at volume. Severity: policy risk. Fix: a self-hosted or commercial tile source configured once in `UPSTREAM`.

### 14.4 Gaps against the wider product vision

These are features named in the product requirements that do not exist, are not on the roadmap as shipped, and should be removed from any marketing language until built. **PLANNED or UNAVAILABLE**, as marked.

- Real-time collaboration, presence and live cursors — **UNAVAILABLE** (no transport).
- Server-side scheduled jobs of any kind: nightly backups, retention pruning, retry sweeps — **UNAVAILABLE** (no scheduler, no worker in this delivery).
- Email of any kind: notifications, invitations, password resets — **UNAVAILABLE** (no mail transport).
- External geocoding, routing, isochrones, spatial analytics — **UNAVAILABLE** (the local gazetteer is the deliberate design).
- Shapefile, DXF, DWG and raster import — **UNAVAILABLE** (the format labels exist; no parser).
- Multiple locations per company — **PLANNED** (the `company_locations` table exists, unused).
- Device registration and per-device sync cursors — **PLANNED** (the `devices` table exists, unused; the client sends the literal device id "web").
- Mobile offline design of forms — **PLANNED** (section 12.6).
- Native mobile applications — **UNAVAILABLE**; the PWA is the mobile story.
- Multi-factor authentication, SSO, SCIM provisioning — **PLANNED** at best.
- Data-subject export and erasure tooling — **PLANNED**.
- Full-text search across custom field values — **UNAVAILABLE** (search covers four core fields, in the browser).

### 14.5 Recommendations, in the order they should be done

1. Fix restore, or make the interface say plainly that it verifies only. A restore that announces success without applying anything is the most dangerous item in this list.
2. Fix the offline sync copy or add the automatic flush, so no user is told a local change is safe when only the browser holds it.
3. Remove the demo credentials from the sign-in screen and require a real `JWT_SECRET` from the environment for any deployment beyond a demonstration.
4. Add authentication to the MBTiles tile endpoint, scoped to organization plus a short-lived signed token, before any shared deployment.
5. Add server pagination and search to `GET /companies`; it is the first thing that breaks at scale.
6. Introduce Alembic, and replace the additive `ADDED_COLUMNS` mechanism with a real migration history.
7. Add sign-in, sign-out, failure and denial rows to the audit trail, and a login rate limit.
8. Wire the eight unenforced permission codes or remove them from the editor, so the role screen stops implying control it does not have.
9. Implement the four media field types and the two generated field types, which are the visible half of the field catalogue.
10. Read the settings document where behaviour lives: map defaults, sync interval, offline limits, appearance.
11. Run the PostgreSQL/PostGIS path end to end and fix what it reveals.
12. Clear the IndexedDB stores on sign-out and warn before losing queued operations.
13. Add a build-time version stamp and a correlation id per request, so an operational incident can be traced to a release.
14. Cut a release process: a tagged build, the test suites as the gate, the ZIP builder as the artifact step, and this document regenerated from the code rather than by hand.

### 14.6 What a newcomer should read first, and in what order

If the goal is to change a screen: section 3 for the screen, section 8 for the calls it makes, section 7 for the tables behind them.
If the goal is to deploy: sections 1.3, 10.1, 10.3 and 13.
If the goal is to audit: sections 5, 6.1 to 6.3, 11 and this section.
If the goal is to migrate: sections 7.2 to 7.5, 8, 10.4 and 13.4.
If the goal is to test: section 13.6 and the evidence log in section 15.
If the goal is to judge scope honestly: section 2.10, then this whole section.

---
## 15. Evidence log: what was verified, how, and with what result

This section exists so a reader can tell verified claims from designed claims. Everything here was executed in the delivered environment on 2026-11-21.

### 15.1 Backend test suite

Command: `.venv/bin/python -m pytest -q` from `geocorp/backend`.
Result: **73 passed**, 0 failed, 3 warnings (all deprecation notices from third-party libraries), about 23 seconds.
Composition: twelve test modules plus the shared fixture file. The four tests added in this build live in `tests/test_sync_lifecycle.py` and cover the operation terminal status, conflict creation on a stale push, payload re-application on retry, and duplicate suppression. One pre-existing test, `test_sync_retry_and_history`, was adjusted because it asserted that a successful push left something to retry — an assertion that encoded the sticky-status defect.

### 15.2 Browser suites

Command: `npm run test:ui` from `geocorp/verification`.
Result: **13 of 13 suites passed**, exit code 0. The suites are sign-in, application flow, offline in a real browser, data plus map, seeded sample data, taxonomy, screens, mobile offline, the interactive map specification, session storage, hostile storage (Web Storage throwing on access), proxy header stripping, and the responsive audit.

The map suite (`npm run test:map`) prints "INTERACTIVE MAP SPECIFICATION PASSED" after sixteen interactive steps and, in this build, the added deep-link step prints "deep link /map?companies=<id>: OK" after asserting a zoom level matching `^Zoom 1[0-9]` and a non-empty details panel.

The responsive audit (`npm run test:responsive`) reports **64 of 64** checks passing: 16 routes at 390×844, 768×1024, 1280×800 and 1600×1000.

### 15.3 Type checking and build

`npx tsc -b` in `geocorp/frontend`: **0 errors**.
`npm run build`: **succeeded**, producing `dist/`.
`GET /openapi.json` against the running API: **96 operations**, matching every count in section 8.

### 15.4 Live defect reproductions and their fixes

Each of the six fixed defects in 14.1 was reproduced before the fix and re-checked after it, against the running server on port 8000 with an administrator session.

- Archive forms: `GET /api/v1/archive/forms` returned 500 before and 200 after; the body is a bare array of form objects, each carrying `archived_fields`. Three new tests pin the behaviour.
- Field archive: `POST /forms/{id}/fields/{key}/archive` returned success before while the stored schema stayed unchanged; after the fix the field object in the draft schema carries `archived: true` and the row in the database differs from before the call. The response shape is `{form_id, field_key, archived}`.
- Deep link: `/map?companies=<one id>` before the fix showed the default view at the default zoom; after it the readout shows "Zoom 14" and the details panel names the record ("SAP Labs Bulgaria" in the run), and a two-id link fits the bounds and shows "Zoom 15".
- Bulk archive: before, pressing "Bulk Archive" deleted the selected rows; after, one row moved to archived, the API total stayed at the original count, the archived count went up by one, and the row was restored by hand at the end of the check.
- Sync operation status: before, 21 operations on disk were all `pending` and never changed; after, all 21 are `applied`. A fresh push against the live server returned `accepted` for the operation and the subsequent pull showed 22 of 22 `applied`, with the company detail reporting "Synchronized" at the incremented version. The test company's field that the proof modified was restored to its original empty value and the proof operation was removed from the log.
- Sync retry: pinned by a test that seeds a `failed` operation with a payload and asserts both that the company receives the payload and that the operation becomes `applied`.

### 15.5 Data state at delivery

59 active companies in total — 49 in the GeoCorp organization and 10 in Metro, which is the isolation fixture — 0 archived, 1 form ("Company Profile", published, 3 sections, 20 fields), 2 map datasets, 2 organizations, 21 sync operations all `applied`, 0 open conflicts. The database file is excluded from the delivery archive by design; the state above is what a reviewer sees in the running environment.

### 15.6 What was not verified

Stated so no reader over-reads the evidence.

- The PostgreSQL and PostGIS path was not executed against a live server; only the SQLite path was.
- The Tauri desktop build was not produced; only the configuration and the frontend build it consumes were verified.
- No load, penetration or accessibility audit was run. Accessibility work is visible in the markup (labels, roles, live regions, keyboard handling) and was checked by inspection and by the touch-target rule of the responsive audit, not by an automated accessibility suite.
- No multi-device synchronization was exercised over a real network partition; offline behaviour was tested by blocking requests in the browser and by driving the IndexedDB layer directly.
- The proof-of-concept tile server and the ZIP builder were exercised, but their own tests are not part of the two suites above.

---

## 16. Appendix: glossary and conventions

**Audit row.** One immutable record in `audit_logs` describing a business action: who, when, what verb, which entity, which details.

**Conflict.** A queued offline change whose base version is behind the server's current version. Stored in `conflict_records`, resolved as local or server.

**Draft schema.** The editable form definition in `forms.draft_schema_json`. Publishing copies it into a `FormVersion`.

**Field key.** The stable string that identifies a custom field inside `custom_fields_json`. Values survive republishing because they are keyed by this string, not by any database id.

**Gazetteer.** The built-in list of 73 cities with coordinates, used to fill a company's location from its city name without any network call. The browser keeps its own copy of 72 of them for autocomplete; the extra server entry is the Bulgarian town of Severn.

**Leaflet engine / MapLibre engine.** The two map implementations the Map screen can switch between. Leaflet is the default and carries the full overlay set; MapLibre is the WebGL alternative with a reduced overlay set.

**MBTiles.** A single-file SQLite container of raster map tiles; uploaded as an offline map pack, served with a TMS y-flip.

**Operation.** A queued write in the client's IndexedDB queue and, after a push, a row in `sync_operations`.

**Organization (tenant).** The isolation boundary. Every business row carries an organization id; every request resolves exactly one.

**Partial.** Present and working with a documented gap — a simplified algorithm, an unenforced setting, a missing screen surface.

**Permission code.** One of the 34 dotted strings such as `companies.archive`. A role holds an array of them; a route requires one.

**Publish.** The act of freezing a draft into an immutable numbered version.

**Soft delete / archive.** Setting `is_archived`, which hides a record from lists, the map and pickers while keeping every value. The alternative, permanent delete, removes the row.

**Sync status.** The string "Pending Sync" or "Synchronized" that the company detail endpoint derives from the presence of `pending` or `failed` operations for that company.

**Taxonomy.** The organization's categories and statuses, each with a colour and (for categories) an icon.

**Tile proxy.** The API endpoint that fetches basemap tiles from OpenStreetMap once, caches them on disk and serves them from the application origin.

**WGS84.** The coordinate system used everywhere: latitude and longitude in decimal degrees, six decimals from the client, ranges −90…90 and −180…180.

---

## 17. Document control

- Document: 15 of 15 in the GeoCorp GIS delivery set.
- Title: GeoCorp GIS — Definitive Technical and Functional Specification.
- Version 1.0, 2026-11-21.
- Scope: the whole application as delivered, including the six defects fixed in the same build.
- Source of truth: the code, read in full for this document, and the live OpenAPI document. Every count in this document (22 tables, 34 permission codes, 96 operations, 61 field types, 54 icons, 14 categories, 5 statuses, 73 cities, 18 routes plus a catch-all, 16 sidebar entries, 17 settings tabs, 64 responsive checks, 73 backend tests, 13 browser suites) was taken from the running system or the source, not from an earlier document.
- Format: plain text, with numbered sections and bullets, no embedded code, JSON or configuration dumps, so every sentence can be selected, copied and reused. Identifiers, field names and exact message strings appear inline in prose where they are needed for reimplementation.
- How to extend it: this document deliberately mirrors the code's own structure. A new screen belongs in section 3, a new endpoint in section 8, a new table in section 7, a new defect in section 14. When behaviour changes, the section that describes it changes with it; the status labels are the contract, and an item should lose its **IMPLEMENTED** label the moment it stops being true.

---

# FILE 3 OF 8: `BASELINE_AND_VERIFICATION_STATUS.md`

# Baseline and Verification Status

## Product scope versus implementation status

The supplied materials distinguish a requested product from a developer-reported implementation snapshot. Keep those concepts separate:

- **Required:** specified product behaviour in the Master Specification.
- **Reported implemented/tested:** developer claims in the dated developer specification.
- **Partially implemented/pending:** developer claims that work remains.
- **Verified/accepted:** only after the agreed acceptance test and evidence are reviewed and approved.

## Reported implementation snapshot

The developer-provided specification dated 2026-11-20 reports a React/TypeScript/Tailwind/Vite frontend, PWA service worker and IndexedDB, Leaflet and marker clustering, FastAPI, and a SQLite sandbox database. It reports desktop Tauri packaging and PostgreSQL/PostGIS as not yet implemented in that snapshot. It also reports several modules as implemented/tested or partially implemented.

These are not independently verified by this documentation package. Refer to Section 22 of the Master Specification for the complete reported-status lists and required verification points.

## Minimum evidence for acceptance

For each requirement or ticket, record:
1. Requirement/ticket ID and exact scope.
2. Build/version and test environment.
3. Test steps and expected result.
4. Actual result and pass/fail.
5. Automated test output and/or reproducible demonstration.
6. Permission and organization context.
7. Online/offline conditions, where relevant.
8. Known limitations and linked defects.
9. Reviewer and acceptance date.

---

# FILE 4 OF 8: `DECISION_REGISTER_SUMMARY.md`

# Decision Register — Items Requiring Owner/Developer Agreement

This is a navigation summary of `03_DELIVERY_AND_QA/OPEN_DECISIONS.md` and the master specification. It does not resolve the decisions.

| ID | Decision | Required output |
|---|---|---|
| DEC-01 | Field types in Release 1 versus later releases | Approved field-type release matrix, including treatment of Color and advanced field types |
| DEC-02 | One company location versus parent company with multiple branches/locations | Approved entity/location model and migration implications |
| DEC-03 | One company form versus multiple form templates per organization | Approved form-to-record relationship and assignment rules |
| DEC-04 | Supported browsers and minimum desktop OS versions | Supported platform/browser matrix and test devices |
| DEC-05 | Launch languages and localization | Language, locale, date, number and coordinate-format policy |
| DEC-06 | Web offline persistence and browser storage limits | IndexedDB/PWA storage, quota, eviction and recovery design |
| DEC-07 | Desktop SQLite spatial strategy | Selected extension/indexing strategy and packaging plan |
| DEC-08 | Dynamic field search/filter/indexing | Data model, index strategy and supported query limits |
| DEC-09 | Attachment limits and safety | File/count/record limits, MIME validation, scanning and quotas |
| DEC-10 | Authentication and offline sessions | Threat model, expiry, revocation and offline access policy |
| DEC-11 | Retention, deletion and legal compliance | Jurisdiction, retention, erasure and backup-expiry rules |
| DEC-12 | Map providers, licensing and downloads | Approved providers, attribution and offline rights |
| DEC-13 | Geographic format compatibility | Format/profile compatibility matrix and sample test datasets |
| DEC-14 | Geocoding and offline address lookup | Provider, costs, limits and offline requirements |
| DEC-15 | Current-location functionality | Consent, permission and platform/offline behaviour |
| DEC-16 | Conflict-resolution authority | Role permissions, compare/merge UX and escalation policy |
| DEC-17 | Form changes while clients are offline | Compatibility and migration rules |
| DEC-18 | Delete-versus-edit and tombstone retention | Deterministic conflict and retention policy |
| DEC-19 | Visibility of unsynchronized changes | Expected collaboration behaviour and user messaging |
| DEC-20 | Synchronization workload and scale | User/device/record/attachment workload assumptions and load-test plan |
| DEC-21 | Final map engine | Approved Leaflet/MapLibre decision with rationale and impact |
| DEC-22 | Target database rollout | Approved production PostgreSQL/PostGIS migration plan from current sandbox state |
| DEC-23 | Delivery sequencing, estimates and ownership | Approved milestones, dependencies, estimates and accountable owners |

## Mandatory decision-record fields

For each decision, record: decision ID, question, options considered, selected option, rationale, owner/approver, date, affected requirements, cost/schedule/security/offline/data impacts, and follow-up tickets/tests.

---

# FILE 5 OF 8: `SOURCE_REGISTER.md`

# Source Register and Traceability Guide

All uploaded files are preserved unchanged in `05_ORIGINAL_SOURCE_FILES/`. This register identifies their primary contribution; it is not a claim that each source is equally authoritative.

| Original uploaded file | Main contribution |
|---|---|
| `11(1).md` | Detailed global buttons, reusable input controls and company-management actions; long interface/control inventory. |
| `111111 - Copy(1).md` | Developer specification covering screens, modules, field types, workflows and interface functionality. |
| `111111(1).md` | Developer specification with main navigation, company management, dynamic forms, maps, offline sync, administration and technical requirements. |
| `ACCEPTANCE_AND_TEST_PLAN.md` | Ticket definition of done, nine critical end-to-end scenarios and initial performance targets. |
| `ARCHITECTURE_BASELINE.md` | Proposed technology stack, logical architecture, data principles, sync rules, API areas and architecture gates. |
| `CONSOLIDATED_SRS.md` | Consolidated functional requirements for platforms, company management, forms, maps, offline sync, import/export and security. |
| `EPICS_AND_TICKETS.md` | Proposed epics, ticket identifiers, acceptance outcomes and dependencies. |
| `FEATURE_CATALOGUE.md` | Twelve module boundaries, dependencies and completion conditions. |
| `GEOCORP_GIS_COMPLETE_SPECIFICATION(2).md` | Developer-reported technical/functional specification and implementation status as of its stated date. |
| `GEOCORP_GIS_EXPANDED_MASTER_SPECIFICATION(2).md` | Expanded product requirements, architecture, interface, forms, GIS, offline sync, data, QA and developer handoff baseline. |
| `OPEN_DECISIONS.md` | Unresolved product, architecture, GIS, synchronization and project-planning decisions and risks. |
| `PROJECT_BRIEF.md` | Product vision, target users/platforms, scope, exclusions, principles and recommended sequence. |
| `README 1(1).md` | Large earlier detailed requirements and technical SRS covering mapping, forms, company records, imports, sync, database, API and backlog. |
| `README(1).md` | Original developer-handoff package navigation and document-authority guidance. |
| `README2.md` | Earlier SRS version covering core requirements, map, company management, dynamic forms, offline operation, architecture and delivery. |

## How to resolve apparent differences

- Prefer the Master Specification for the consolidated product scope, while checking the original source when wording or provenance matters.
- Treat older SRS/README documents as historical requirement sources; do not assume that a later file automatically invalidates a requirement that appears only in an earlier source.
- Treat developer implementation status as reported status. Verify against tests, demonstrations, API behaviour and acceptance evidence.
- If two requirements genuinely conflict, add or retain an entry in `OPEN_DECISIONS.md`; do not invent a resolution.
- Record any accepted resolution in a decision log and update every affected document.

---

# FILE 6 OF 8: `d.md`

Here is the complete, copy-pasteable **GeoCorp GIS** developer specification so another developer can build the entire system from scratch:

```markdown
# GEOCORP GIS — COMPLETE DEVELOPER SPECIFICATION (BUILD FROM SCRATCH)

## 1. SYSTEM OVERVIEW
Build an offline-first, multi-tenant **Company Mapping & Management System (GIS)** for Web (PWA) and Desktop (Tauri) with a central Python + FastAPI backend.
- **Coordinate System:** WGS84 / EPSG:4326 (`latitude`: -90..90, `longitude`: -180..180).
- **Core Capabilities:** Interactive GIS map, dynamic schema-less form builder with immutable versioning, company & attachment management, offline-first local persistence + incremental sync with conflict resolution, multi-format import/export, RBAC permissions, audit logging, and full ZIP backup/restore.

---

## 2. ARCHITECTURE & TECH STACK
- **Frontend (Web PWA):** React + TypeScript + Vite + Tailwind CSS + Lucide Icons.
  - **Map Engine:** Leaflet + `leaflet.markercluster` (HTML5/DOM/Canvas compatible, no WebGL2 required; optional MapLibre GL JS where WebGL2 is available).
  - **Offline Storage:** IndexedDB (`idb`) with stores: `companies`, `forms`, `sync_queue`, `meta` (`device_id`).
  - **PWA:** `manifest.webmanifest` + Service Worker (`/sw.js`) caching app-shell assets for offline startup.
- **Desktop (Target):** Tauri (Windows `.msi`, macOS `.dmg`, Linux `.AppImage`/`.deb`) backed by local SQLite.
- **Backend:** Python 3.12+ + FastAPI + Pydantic + PyJWT + `openpyxl`.
  - **Development DB:** SQLite (`app.db`).
  - **Production DB:** PostgreSQL 15+ with PostGIS 3+ (`GEOMETRY(Point, 4326)` + GIST spatial index + `JSONB` + GIN index).

---

## 3. DATABASE SCHEMA
Create the following tables (all tenant data isolated by `organization_id`):
1. `organizations` (`id`, `name`, `slug`, `description`, `settings_json`, `created_at`)
2. `users` (`id`, `email`, `name`, `password_hash`, `is_active`, `created_at`)
3. `roles` (`id`, `name`, `description`, `permissions_json`)
4. `organization_members` (`id`, `organization_id`, `user_id`, `role_id`, `created_at`)
5. `forms` (`id`, `organization_id`, `name`, `description`, `status`, `active_version`, `draft_schema_json`, `created_at`, `updated_at`)
6. `form_versions` (`id`, `form_id`, `organization_id`, `version`, `schema_json`, `published_by`, `published_at`) — immutable snapshots.
7. `companies` (`id`, `organization_id`, `form_id`, `form_version`, `name`, `category`, `description`, `address`, `city`, `country`, `latitude`, `longitude`, `custom_fields_json`, `version`, `is_archived`, `created_by`, `updated_by`, `created_at`, `updated_at`)
8. `attachments` (`id`, `organization_id`, `company_id`, `filename`, `content_type`, `size_bytes`, `checksum`, `storage_path`, `created_by`, `created_at`)
9. `map_datasets` (`id`, `organization_id`, `name`, `format`, `size_bytes`, `geojson_data`, `is_active`, `created_at`)
10. `sync_operations` (`operation_id`, `organization_id`, `device_id`, `entity_type`, `entity_id`, `op_type`, `status`, `created_at`)
11. `conflict_records` (`id`, `organization_id`, `company_id`, `company_name`, `field_key`, `local_value`, `server_value`, `local_version`, `server_version`, `status`, `resolved_by`, `resolved_at`, `created_at`)
12. `audit_logs` (`id`, `organization_id`, `user_id`, `user_email`, `action`, `entity_type`, `entity_id`, `details_json`, `created_at`)

---

## 4. AUTHENTICATION & RBAC
- **JWT (`HS256`)** accepted via `Authorization: Bearer <token>`, `X-Auth-Token: <token>` header, or `?token=<token>` query parameter (for `<img>` and file downloads).
- **Organization Switching:** `X-Organization-Id` header.
- **Roles:** `Organization Administrator`, `Form Manager`, `Company Editor`, `Viewer`.
- **Backend Enforcement:** Every endpoint uses `require_permission("...")` (`forms.view`, `forms.edit`, `forms.publish`, `fields.archive`, `companies.view`, `companies.create`, `companies.edit`, `companies.archive`, `data.import`, `data.export`, `sync.manage`, `maps.import`, `audit.view`, `backup.create`, `backup.restore`, `settings.users.manage`).

---

## 5. REST API ENDPOINTS (`/api/v1`)
- **Auth:** `POST /auth/login`, `GET /auth/me`
- **Orgs & Users:** `GET/POST /organizations/users`, `GET /organizations/roles`
- **Forms:** `GET/POST /forms`, `GET/PATCH /forms/{id}`, `POST /forms/{id}/publish`, `POST /forms/{id}/fields/{key}/archive`
- **Companies:** `GET/POST /companies`, `GET/PATCH/DELETE /companies/{id}`, `POST /companies/{id}/restore`
- **Attachments:** `POST /attachments` (multipart), `GET /attachments/{id}`
- **Map Datasets:** `GET/POST /map-datasets`, `POST /mbtiles/upload`, `GET /mbtiles/{ds_id}/tiles/{z}/{x}/{y}`
- **Sync:** `POST /sync/push`, `GET /sync/pull`, `GET /sync/conflicts`, `POST /sync/conflicts/{id}/resolve`
- **Import / Export:** `POST /import/parse`, `POST /import/execute`, `GET /export?format=csv|json|geojson|xlsx|kml|kmz`
- **Admin & Backup:** `GET /audit-logs`, `GET /backup`, `GET /backup/zip`, `POST /backup/restore`

---

## 6. FRONTEND SCREENS & FEATURES
1. **Login Screen:** Email/password + quick demo accounts.
2. **Dashboard:** Live KPIs (Total Companies, Active Forms, Pending Sync, Sync Conflicts), category breakdown, recent updates, quick actions.
3. **Interactive Map:**
   - Category-colored markers, `leaflet.markercluster` clustering & spiderfying, selected marker highlight ring, hover tooltips, persistent popups (`View Full Details`, `Edit`).
   - Toolbar: Search, Category filter, `Markers (N)`, `Labels On/Off`, `Company List` (synchronized left drawer), `Add Company`, Zoom In/Out, Reset View, Fit All, Fullscreen, Scale bar, Live WGS84 coordinates.
4. **Right-Hand Company Details Panel:**
   - Overview, Location (`Copy` coordinates), Dynamic Custom Fields (auto-rendered in form section order), Photographs & Documents (thumbnail gallery, lightbox viewer, `Upload`, downloadable files), Record Metadata, `Edit`, `Center`, `Archive`.
5. **Company Registration / Edit Modal:**
   - Dynamic form renderer supporting conditional visibility, safe arithmetic formula evaluation (`+ - * / ()` with `{field_key}`), repeating sections, multi-select, ratings, and an interactive **Choose Location on Map** mini-map picker.
6. **3-Panel Dynamic Form Builder:**
   - **Left:** 20 field types (`text`, `textarea`, `integer`, `decimal`, `currency`, `date`, `time`, `datetime`, `boolean`, `select`, `multiselect`, `email`, `phone`, `url`, `address`, `coordinates`, `formula`, `relationship`, `repeating_section`, `rating`) + `Add Section`.
   - **Center:** Drag-and-drop field reordering, section ↑/↓ reordering, `Archive Field` (preserves historical data).
   - **Right:** Field Properties (Label, Key, Required, Options, Formula).
   - **Toolbar:** `Preview`, `Save Draft`, `Publish Version`.
7. **Import / Export:** Upload & preview `.csv`, `.xlsx`, `.json`, `.geojson`, `.kml`, `.kmz`; export to all 6 formats.
8. **Sync Centre:** Online/Offline status + simulated offline toggle, IndexedDB queue, `Sync Now`, Conflict Resolution (`Keep Local` / `Keep Server`).
9. **Settings:** Users & Roles, Map Datasets, Audit History, Backup (JSON Snapshot, Complete ZIP Backup, Restore from ZIP).

---

## 7. ACCEPTANCE CRITERIA
- All 7 backend `pytest` integration tests pass (RBAC, org isolation, form versioning & field archival, sync conflict detection/resolution, GeoJSON/XLSX/KML/KMZ import & export, ZIP backup/restore).
- Frontend builds with 0 TypeScript/Vite errors (`tsc -b && vite build`).
- Offline edits persist in IndexedDB across browser restarts and sync cleanly when reconnected.
```

# GEOCORP GIS — COMPLETE INTERACTIVE MAP FUNCTIONAL & TECHNICAL SPECIFICATION

## 1. MAP ENGINE & COORDINATE SYSTEM
- **Engine:** Leaflet (`leaflet`) + `leaflet.markercluster` (HTML5/DOM/Canvas compatible, works in all browsers without WebGL2).
- **Coordinate Reference System:** WGS84 / `EPSG:4326` (`latitude`: -90 to +90, `longitude`: -180 to +180).
- **Base Layer:** OpenStreetMap raster tiles (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`) when online, or local **MBTiles** (`/api/v1/mbtiles/{id}/tiles/{z}/{x}/{y}`) and **GeoJSON** vector overlays when offline.

---

## 2. COMPANY MARKERS & CLUSTERING
- **Data Binding:** Every company with valid `latitude` and `longitude` is rendered as a marker keyed by its permanent `company.id`. Companies without coordinates are excluded from the map (never placed at invented coordinates) but remain in the Companies list.
- **Category Styling:** Markers are color-coded by `company.category` (e.g., Technology `#2563eb`, Logistics `#0d9488`, Energy `#d97706`, Manufacturing `#7c3aed`, Healthcare `#dc2626`, General `#475569`) and display the company's initial.
- **Selected State:** Selecting a company highlights its marker with a larger size (34px vs 28px), gold border (`#facc15`), and blue outer ring. Selecting another company or closing the panel restores the previous marker.
- **Clustering:** `L.markerClusterGroup({ maxClusterRadius: 45, spiderfyOnMaxZoom: true })` automatically groups nearby markers into numbered clusters. Clicking a cluster zooms in; at max zoom, overlapping markers at identical coordinates spiderfy so every company remains individually selectable.

---

## 3. HOVER, CLICK & POPUP INTERACTIONS
- **Hover (Desktop):** Moving the pointer over a marker displays a summary tooltip (`Name`, `Category`, `City`).
- **Click Sequence:**
  1. Clicking a marker opens a **persistent compact popup** anchored to the marker (stays open while moving the mouse until closed or another marker/map background is clicked).
  2. **Popup Contents:** Company Name, Category badge, short Description (up to 80 chars), Full Address, Telephone, Email, WGS84 Coordinates, and two action buttons:
     - **View Full Details:** Opens the right-hand **Company Details Panel** without leaving the map.
     - **Edit:** Opens the **Company Registration / Edit Modal** pre-populated with the company's data (if user has `companies.edit` permission).

---

## 4. RIGHT-HAND COMPANY DETAILS PANEL
Opens alongside the map when **View Full Details** is clicked:
- **Header:** Category badge, Company Name, Close (`X`) button.
- **Action Bar:** `Edit` (permission-gated), `Center` (centers map on marker), `Archive` (soft-deletes with confirmation).
- **Sections:**
  - **Company Overview:** Full description.
  - **Location (WGS84):** Full address + coordinates + `Copy` button.
  - **Dynamic Custom Fields:** Automatically renders all populated custom fields in the active form's section and field order (no hardcoded field list).
  - **Photographs & Documents:** Fetches `/api/v1/companies/{id}` attachments; displays image thumbnails (click to open full-size lightbox), downloadable document links, and an `Upload` button.
  - **Record Metadata:** Record ID, Form Version, Record Version, and Sync Status (`Synchronized` or `Pending Sync`).

---

## 5. MAP TOOLBAR, CONTROLS & SYNCHRONIZED LIST
- **Top-Left Floating Bar:**
  - **Search Input:** Filters markers in real time by Name, City, or Address.
  - **Category Dropdown:** Filters markers by category (`All Categories` or specific category).
  - **Markers (`N`) / Markers Hidden:** Toggles company marker layer visibility.
  - **Labels On / Labels Off:** Toggles permanent company name tooltips next to all markers.
  - **Company List / Hide List:** Opens a collapsible left-hand list synchronized with the active search/category filters. Clicking any item centers the map on that company and opens its Details Panel.
  - **Add Company:** Opens the Registration Modal (permission-gated: `companies.create`).
- **Top-Right Navigation Controls:**
  - **Zoom In (`+`)** & **Zoom Out (`-`)**
  - **Reset Default View:** Returns to default center (`42.6977, 23.3219`, zoom `11`).
  - **Fit All Visible Markers:** Computes `L.latLngBounds` of all filtered markers and fits them in view.
  - **Toggle Fullscreen:** Expands/exits fullscreen while preserving map state.
- **Bottom Indicators:**
  - **Bottom-Left:** Dynamic metric scale bar (`L.control.scale`).
  - **Bottom-Right:** Live Zoom level and cursor WGS84 coordinates (`Lat: XX.XXXX | Lng: YY.YYYY`).

---

## 6. COORDINATE PICKER (REGISTRATION & EDITING)
Inside the **Add / Edit Company Modal**, clicking **Choose Location on Map** opens an interactive mini-map:
- Clicking anywhere on the mini-map places/moves the pin and populates `latitude` and `longitude` (6 decimal places).
- Manual entry is also supported with strict WGS84 validation (`-90..90`, `-180..180`).

# GEOCORP GIS — COMPLETE MODULE-BY-MODULE FUNCTIONAL & TECHNICAL BREAKDOWN

## 1. AUTHENTICATION & MULTI-ORGANIZATION ACCESS
- **Login Screen:** Accepts Email & Password (`POST /api/v1/auth/login`), returns a JWT (`HS256`), and fetches user profile + permissions (`GET /api/v1/auth/me`).
- **Token Transport:** Sent via `Authorization: Bearer`, `X-Auth-Token` header, and `?token=` query parameter (for `<img>` and file downloads). Stored in `localStorage` with an in-memory fallback for sandboxed iframes.
- **Organization Isolation:** Every API query filters by `organization_id` (or `X-Organization-Id` header). Users in one organization cannot view or modify another organization's data.

---

## 2. DASHBOARD
- **Summary Cards:** Live counts of Total Companies (and how many have valid map coordinates), Active Forms (with published version), Pending Sync operations, and Sync Conflicts.
- **Widgets:** Companies by Category breakdown and Recently Updated Companies list.
- **Quick Actions:** `Add Company`, `Open Map`, `View All` (Companies), `Form Builder`, `Import / Export`, `Sync Centre`.

---

## 3. COMPANIES DIRECTORY & BULK OPERATIONS
- **Table:** Displays Company Name (with `OFFLINE` badge if pending sync), Category, Location, Coordinates, and Actions.
- **Filtering & Sorting:** Real-time Search, Category dropdown, Sort (`Last Updated` / `Name A–Z`), `Clear Filters`, and `Print`.
- **Multi-Select & Bulk Bar:** Individual checkboxes + `Select All` header checkbox. Selecting rows reveals `Bulk Export CSV`, `Bulk Archive` (with confirmation), and `Deselect All`.
- **Row Actions:** `Map` (jumps to Interactive Map centered on the company), `Edit / View`, `Duplicate` (opens modal pre-filled as a copy), and `Archive` (soft delete).

---

## 4. COMPANY REGISTRATION & EDITING MODAL
- **Standard Fields:** Company Name (required), Category, Description, Street Address, City, Country, Latitude, Longitude.
- **Interactive Coordinate Picker:** `Choose Location on Map` toggles a Leaflet mini-map; clicking sets `latitude` and `longitude` (6 decimals) with WGS84 validation (`-90..90`, `-180..180`).
- **Dynamic Form Rendering:** Automatically renders all non-archived fields from the active published form, supporting conditional visibility, `multiselect` checkboxes, `rating` (1–5 stars), `repeating_section` (add/remove entries), and `formula` (live-calculated via safe recursive-descent parser).
- **Photographs & Documents:** `Add Photos / Files` (`<input type="file" multiple />`) queues files, allows removal before saving, and uploads them to `POST /api/v1/attachments` on save.

---

## 5. DYNAMIC FORM BUILDER (3-PANEL)
- **Left Panel (Field Library):** 20 field types (`text`, `textarea`, `integer`, `decimal`, `currency`, `date`, `time`, `datetime`, `boolean`, `select`, `multiselect`, `email`, `phone`, `url`, `address`, `coordinates`, `formula`, `relationship`, `repeating_section`, `rating`) + `Add Section`.
- **Center Panel (Form Canvas):** Drag-and-drop field reordering, section `↑`/`↓` reordering, inline section renaming, `Archive Field` (sets `archived: true` while preserving historical company values).
- **Right Panel (Field Properties):** Edit Display Label, inspect stable Internal Key, toggle Required, edit Dropdown Options, and configure Formula Expressions (`{field_key}`).
- **Toolbar:** `Preview / Edit Mode`, `Save Draft` (`PATCH /api/v1/forms/{id}`), and `Publish Version` (`POST /api/v1/forms/{id}/publish` — creates an immutable `form_versions` snapshot).

---

## 6. IMPORT & EXPORT
- **Export (`GET /api/v1/export?format=...`):** One-click download in **CSV**, **GeoJSON**, **JSON**, **XLSX**, **KML**, and **KMZ**.
- **Import (`POST /api/v1/import/parse` & `/execute`):** Accepts `.csv`, `.xlsx`, `.json`, `.geojson`, `.kml`, and `.kmz`, displays a preview table of parsed records + coordinates, and executes batch import on confirmation.

---

## 7. OFFLINE STORAGE & SYNCHRONIZATION CENTRE
- **Local Persistence:** IndexedDB (`geocorp_offline_db`) stores `companies`, `forms`, `sync_queue`, and `meta` (`device_id`). PWA Service Worker (`/sw.js`) caches app-shell assets for offline startup.
- **Online / Offline Mode:** Listens to browser `online`/`offline` events plus a manual `Online / Offline Mode` toggle in the top bar.
- **Offline Writes:** Saving a company offline writes to IndexedDB and enqueues an idempotent `SyncOperation` (`operation_id`, `device_id`, `entity_id`, `op_type`, `base_version`, `payload`).
- **Sync Now & Conflict Resolution:** `POST /api/v1/sync/push` detects version mismatches (`base_version < server_version`) and creates `conflict_records`. In **Sync Centre**, users compare Local vs. Server values and click `Keep Local` or `Keep Server`.

---

## 8. SETTINGS, USERS, DATASETS, AUDIT & BACKUP
- **Users & Roles:** List members, `+ Add User` (`POST /organizations/users`), inline `Assign Role` dropdown (`PATCH /organizations/users/{id}`), and `Activate / Deactivate` toggle.
- **Map Datasets:** Import GeoJSON vector layers (`POST /map-datasets`) or MBTiles SQLite tile archives (`POST /mbtiles/upload`, served via `GET /mbtiles/{id}/tiles/{z}/{x}/{y}`).
- **Audit History:** Immutable log (`GET /audit-logs`) recording user, action, entity, and timestamp.
- **Backup & Restore:** `Download Complete ZIP Backup` (`/backup/zip` with `manifest.json`, JSON tables, and binary `attachments/`), `Download JSON Snapshot` (`/backup`), and `Restore from ZIP` (`/backup/restore`).

---

# FILE 7 OF 8: `GEOCORP_GIS_COMPLETE_MASTER_SPECIFICATION_UPDATED.md`

# GEOCORP GIS
# COMPLETE MASTER PRODUCT, FUNCTIONAL, INTERFACE AND TECHNICAL SPECIFICATION

**Document purpose:** Consolidated developer handoff, implementation reference, QA baseline and final acceptance checklist  
**Project:** GeoCorp GIS — Offline-First Company Mapping & Management System  
**Platforms:** Web application (React/TypeScript PWA) and desktop application (Tauri; Windows, macOS and Linux)  
**Coordinate reference system:** WGS84 / EPSG:4326  
**Source basis:** All five project specification files supplied in this conversation  
**Document rule:** The Expanded Master Specification is the primary consolidated requirements document. The complete source documents are preserved in the annexes so detailed controls, implementation notes, and source-specific requirements are not lost.

---

## DOCUMENT GOVERNANCE AND HOW TO USE THIS SPECIFICATION

1. This document combines the supplied product requirements, expanded master requirements, detailed interface/control inventories, and the developer-reported technical baseline.
2. Requirements describe what the finished product must do. A developer status label such as “implemented” or “tested” is a reported status, not independent acceptance.
3. Where source documents differ (for example, map-engine choice, exact field catalogue, or whether a capability is already implemented), the difference is retained for developer clarification rather than silently resolved.
4. The developer must identify each requirement as **Implemented and evidenced**, **Partially implemented**, **Not implemented**, or **Not applicable with written justification**.
5. No requested feature may be removed from scope merely because it is not currently implemented. Any proposed scope change requires written approval.
6. All controls must work, persist correctly, respect permissions, provide clear feedback, and be covered by functional tests.
7. The source annexes intentionally preserve overlapping material. The primary master specification governs where it consolidates a requirement; annexes provide detailed inventories and traceability.

## MASTER CONTENTS

- Product vision, scope and worldwide mapping expectations
- Target architecture, environments and engineering principles
- Organizations, accounts, authentication, users, roles and granular permissions
- Global application shell, navigation, controls and dashboard
- Company registration, editing, details, contacts, branches, attachments and lifecycle
- Dynamic form builder, field catalogue, properties, validation, conditional logic, formulas, relationships, repeating sections and versioning
- Interactive map, markers, clustering, selection, popups, full details, layers, basemaps and saved views
- Offline map/data manager, formats, coverage, storage and licensing
- Offline operation, local persistence, synchronization, conflicts and attachment transfer
- Import/export workflows, formats, mapping, validation and duplicate detection
- Attachments and media
- Categories, statuses, labels and marker styles
- Settings and configuration centre
- Backup, restore, data portability, archive and permanent deletion
- Audit history, notifications, error handling, performance, accessibility and reliability
- Database, API, data model and security
- Testing, acceptance evidence, deployment, maintenance and developer deliverables
- Detailed interface/button/control inventories and source annexes

---

# PART I — CONSOLIDATED MASTER REQUIREMENTS

# GEOCORP GIS
# Complete Consolidated Product Requirements, Functional Specification and Development Acceptance Document

**Document status:** Expanded master specification  
**Project:** GeoCorp GIS — Offline-First Company Mapping & Management System  
**Platforms:** Web application (React/TypeScript PWA) and desktop application (Tauri; Windows, macOS and Linux)  
**Coordinate reference system:** WGS84 / EPSG:4326  
**Baseline source:** Developer-provided “GEOCORP GIS — COMPLETE CONSOLIDATED TECHNICAL & FUNCTIONAL SPECIFICATION”, dated 2026-11-20  
**Purpose:** This document consolidates the developer's current specification with the full product requirements previously requested by the project owner. It is intended to be the shared reference for implementation, testing, demonstrations and final acceptance.

---

## 0. How to read this document

This document separates three things so that requested functionality is not mistaken for completed functionality:

- **Required product behaviour:** what GeoCorp GIS must do when complete.
- **Developer-reported baseline:** what the supplied developer document says is implemented, partially implemented or pending.
- **Acceptance evidence:** what the developer must demonstrate or provide before an item can be accepted.

The developer-reported status is not independent verification. A feature marked “implemented” must still pass the acceptance tests in this document. A feature must not be removed from scope merely because it is not yet implemented.

Where a detailed design decision has not been agreed, the developer must propose and document a safe implementation rather than silently omit the requirement.

## 1. Product vision and scope

GeoCorp GIS is a multi-organization, offline-first geographic company information and management system. It combines an interactive world map, company and location records, configurable registration forms, photographs and documents, organizational administration, user permissions, data import/export, offline map datasets, and controlled synchronization between devices and a central server.

The system must support:
1. Creating and managing multiple organizations, each with its own users, roles, settings, forms, categories, companies, map layers and audit history.
2. Registering companies and other configurable business/location records through forms designed by authorized users.
3. Viewing and managing records through both a searchable list and an interactive map.
4. Opening a company marker or list item to view the complete record, including all custom fields, coordinates, photos, files, contacts and history.
5. Using core company, form, list and map functions while disconnected, subject to the datasets and records already stored on the device.
6. Synchronizing local changes safely when connectivity returns, including attachments and conflict resolution.
7. Importing, exporting, backing up and restoring organization data without silently losing information.
8. Controlling access through organization-scoped roles and permissions, with server-side enforcement.
9. Configuring the application through comprehensive settings and administration tools.
10. Providing a reliable web application and installable desktop application.

**Worldwide mapping clarification:** the application must support geographic coordinates worldwide. Offline map imagery is available only for geographic areas and zoom levels for which map data has been legally obtained and downloaded or installed. The application must clearly show map coverage and must never imply that all worldwide basemaps are stored offline by default.

## 2. Architecture and technical requirements

### 2.1 Target architecture

The developer-provided target architecture is retained:
- Web UI: React + TypeScript + Vite, installable as a PWA.
- Desktop shell: Tauri for Windows, macOS and Linux.
- Map: current Leaflet implementation with marker clustering; MapLibre may be proposed where it provides a justified benefit, but a map-engine change is not required solely for its own sake.
- Backend: Python + FastAPI, versioned API under `/api/v1`.
- Production central database: PostgreSQL + PostGIS.
- Desktop local database: SQLite.
- Web local persistence: IndexedDB.
- Offline geographic data: support the agreed formats in Section 8.
- Attachments: managed as binary files with metadata and integrity checks, not embedded as large base64 strings in company JSON records.

### 2.2 Architectural principles

- Offline-first writes: save locally first, then enqueue synchronization.
- Stable identifiers: use UUIDs or another documented globally unique ID strategy for organizations, companies, forms, fields, attachments, operations and devices.
- Dynamic forms: custom values are stored against stable field IDs; adding a form field must not require a physical database column.
- Immutable published versions: a published form version must not be silently edited in place.
- Organization isolation: every organization-owned record and every relevant query must be scoped to the authenticated organization.
- Server-side authorization: hiding a button is not security; the API must independently authorize every action.
- Idempotent synchronization: retrying an operation must not create duplicate records or duplicate attachments.
- Data integrity: use transactions, validation, checksums and recoverable operations for imports, restores and migrations.
- Auditability: important administrative and data-changing actions must be attributable to a user/device and timestamp.
- Maintainability: document environment variables, migrations, build steps, deployment, backup, restore and upgrade procedures.

### 2.3 Environments and configuration

Provide separate documented development, test/staging and production configurations. Secrets must not be committed to source control. Include configuration for API URL, database, storage, authentication secrets, allowed origins, logging, upload limits, sync behaviour, backup location and map-data storage. Provide a sample environment file containing placeholders only.

## 3. Organization, account and access management

### 3.1 Multi-organization model

A user may belong to one or more organizations. The user must be able to select or switch between organizations they are authorized to access. Data, forms, categories, settings, map layers, users and audit logs must remain separated by organization unless a specifically authorized cross-organization feature is designed.

Organization profile fields should be configurable and include, at minimum:
- Organization name and display name
- Logo and optional branding
- Registration or reference number (optional)
- Address, country, region, city and contact details
- Website and general email/telephone
- Time zone, preferred language and date/number formats
- Default map view and coordinate display preferences
- Organization status (active, suspended or archived where applicable)

Authorized organization administrators must be able to create and update the organization profile, invite or add members, assign roles, deactivate access and review organization activity.

### 3.2 Users and authentication

Provide:
- Sign in and sign out.
- Secure password handling and password reset/change flows.
- Session/token renewal and expiration.
- Account activation/deactivation and invitation acceptance.
- User profile with name, email, contact details, preferred language and display preferences.
- Clear handling of expired sessions while offline; cached data must not bypass authorization policy.
- Optional multi-factor authentication may be proposed as a production security enhancement.

Do not expose demo credentials in production. Any development demo accounts must be clearly marked and disabled or replaced before production deployment.

### 3.3 Roles and permissions

Provide configurable organization-scoped roles and permission assignments. The initial role templates should include:
- Organization Administrator
- Form Manager
- Company Manager/Editor
- Data Import/Export Manager
- Map/Data Manager
- Viewer
- Auditor (read-only access to audit/history, if enabled)

The permission model must be granular enough to control:
- View organization, companies, company fields and attachments.
- Create, edit, duplicate, archive, restore and permanently delete companies.
- View, create, edit, publish, archive and restore forms and form fields.
- Manage categories, statuses, marker styles and map layers.
- Import, export, backup and restore.
- Manage users, roles, invitations and organization settings.
- View and export audit logs.
- Manage offline map datasets.
- Resolve synchronization conflicts.

Support role assignment and, where justified, explicit user-level permission overrides. Define precedence clearly. Deny access by default when permission is absent. Enforce permissions on the backend and test attempts to call restricted endpoints directly.

## 4. Global application layout and navigation

### 4.1 Global shell

The application must have:
- Organization logo/name and organization switcher.
- Main navigation sidebar with Dashboard, Map, Companies, Form Builder, Import/Export, Sync Centre, Offline Maps/Data, Users & Roles (permission-controlled), Audit History (permission-controlled), Backup/Restore (permission-controlled), Settings and Help.
- Top bar showing active organization, online/offline state, pending synchronization count, conflict indicator, current user and role, notifications and sign-out.
- Consistent page titles, breadcrumbs where useful, loading indicators, empty states, confirmation dialogs and error messages.
- Responsive layouts for desktop and tablet-sized screens. Mobile browser usability should be considered for essential viewing and data entry even if desktop is the primary workflow.

### 4.2 Global control behaviour

All visible controls must perform their stated action. No decorative or nonfunctional buttons may be presented as complete functionality. Buttons must have permission-aware visibility and backend authorization.

Common actions:
- Home, Back, Forward, Refresh
- Add, View, Edit, Save, Save and Close, Save and Add Another, Cancel, Reset
- Duplicate, Archive, Restore, Delete, Permanently Delete
- Search, Filter, Clear Filters, Sort, Group
- Select, Select All, Deselect All, Select Visible, Select by Area
- Bulk Edit, Bulk Categorize, Bulk Change Status, Bulk Archive, Bulk Export
- Import, Export, Download, Upload, Print where appropriate
- Copy, Copy Coordinates, Copy Link
- Undo/Redo only where the operation can be safely reversed
- Help, Close, Expand/Collapse, Fullscreen
- Settings and user profile actions

For each action specify: permission required, validation, confirmation requirement, online/offline behaviour, success feedback, failure feedback, audit event and whether the action is reversible.

## 5. Dashboard

Display organization-level summary information, subject to the user's permissions:
- Total companies/records.
- Active, archived and recently updated records.
- Category and status distribution.
- Active forms and published form versions.
- Pending local synchronization operations.
- Synchronization conflicts.
- Offline map datasets and coverage summary.
- Recent activity and recent records.
- Storage usage where available.
- Quick actions: Add Company, Open Map, Import Data, Create Form, Sync Now.

Dashboard figures must respect the selected organization and current permissions. Clearly distinguish local unsynchronized changes from server-confirmed totals when offline.

## 6. Company and location management

### 6.1 Company record

A company record must support:
- Unique record ID.
- Company/business name (required unless the organization configures a different primary label).
- Category and optional subcategory.
- Status (configurable, for example active, inactive, pending, closed).
- Address components: country, region/state, city, street, building, postal code.
- Main telephone, email and website.
- Latitude and longitude in WGS84 / EPSG:4326.
- Optional location accuracy/source and geocoding metadata.
- Description/notes.
- Dynamic custom fields from the selected form version.
- Contacts and other repeating data.
- Photos, logo and document attachments.
- Created by, created date, updated by, updated date, device/source and record version.
- Archived state and archive metadata.

The developer must document whether a company can have one primary location only or multiple locations/branches. The preferred product capability is to support multiple branches/locations linked to a parent company, with each location independently mappable and identifiable.

### 6.2 Registration and editing

The registration/edit screen must:
- Render the correct published form version for the record.
- Group fields into sections.
- Show required indicators, help text, placeholders and validation messages.
- Support all field types in Section 7.
- Save as draft where permitted.
- Save, Save and Close, Save and Add Another, Cancel and Reset.
- Preserve entered values if validation fails.
- Warn before leaving with unsaved changes.
- Work offline for locally available forms and data.
- Clearly identify whether a record is local-only, synchronized or in conflict.

### 6.3 Location selection

Provide three ways to set a location:
1. Click a point on the map.
2. Enter latitude and longitude manually.
3. Use an address/geocoding service when online and configured.

Requirements:
- Display coordinates in WGS84 decimal degrees.
- Validate latitude from -90 to +90 and longitude from -180 to +180.
- Make the coordinate order explicit in the UI (latitude, longitude).
- Provide clear/reset location action.
- Allow map zoom/pan while selecting.
- Show selected marker and coordinate readout.
- Never silently swap latitude and longitude.
- Address lookup must show candidate results for user confirmation and must not overwrite manually confirmed coordinates without consent.

### 6.4 Company list and record actions

Provide table/list view with configurable columns, sorting, pagination or virtual scrolling, filters, saved views and bulk selection. Users with permission can:
- Open/view details.
- Edit.
- Duplicate.
- Open on map / center map.
- Change category or status.
- Archive and restore.
- Permanently delete under the safeguards in Section 16.
- Export selected or filtered records.

### 6.5 Company details panel

Opening a marker or list record must show the complete record, not just a short popup. The details view should include:
- Name, category, status and key identifiers.
- Address and map location.
- All standard and custom form fields, grouped by section.
- Contacts/branches/repeating sections.
- Photo gallery with thumbnails and full-size lightbox.
- Document list with file name, type, size, upload date and download/open action.
- Record metadata and synchronization state.
- Available actions: Edit, Center on Map, Copy Coordinates, Copy Address, Open Website, Call, Email, Archive/Restore, View History and Delete if authorized.

Attachments must be permission-checked and must not be publicly accessible by guessing a URL.

## 7. Dynamic form builder — complete requirements

### 7.1 Builder layout

Use a clear three-panel builder:
- **Field Library:** available field types, searchable and grouped.
- **Form Canvas:** form sections and field order.
- **Field Properties:** configuration for the selected field or section.

Provide form list, create, rename, duplicate, preview, save draft, publish, version history, compare versions, archive and restore.

### 7.2 Required field types

All of the following must be fully implemented, not merely displayed in the field library:

1. Short text
2. Long text / textarea
3. Integer
4. Decimal
5. Currency
6. Percentage
7. Date
8. Time
9. Date and time
10. Yes/No / boolean
11. Single-choice dropdown
12. Multiple-choice dropdown
13. Radio group
14. Checkbox group
15. Email
16. Telephone
17. URL / website
18. Rating
19. Address
20. Coordinates / map location
21. Image upload
22. File/document attachment
23. Formula / calculated field
24. Relationship / linked record
25. Repeating section / repeating group

For every type, support appropriate label, stable internal field ID, help text, placeholder, required/optional, default value, read-only/disabled state where appropriate, validation, visibility rules, display formatting and data export/import mapping.

### 7.3 Field configuration

Field properties should include, as applicable:
- Display label and internal key (internal key must remain stable when label changes).
- Description/help text and placeholder.
- Required/optional.
- Default value.
- Minimum/maximum length or numeric value.
- Decimal precision and rounding policy.
- Currency code and formatting.
- Date/time format and time zone behaviour.
- Dropdown options, option labels and stable option values.
- Whether multiple selections are allowed.
- File/image accepted types, maximum size and count.
- Formula definition and dependencies.
- Relationship target form/entity and allowed relationship cardinality.
- Repeating-section child fields and minimum/maximum entries.
- Conditional visibility and conditional required rules.
- Validation rules and user-friendly error messages.
- Searchability and whether the field appears in list/map popups.
- Whether the field can be used in filters, sorting, grouping and exports.

### 7.4 Form sections and ordering

Authorized users must be able to:
- Add, rename, reorder, collapse and remove sections.
- Add, edit, duplicate, reorder, archive and restore fields.
- Move fields between sections.
- Reorder fields using drag-and-drop and accessible move-up/move-down controls.
- Preview the form as a user will see it.
- Save drafts without affecting published forms.

### 7.5 Conditional logic and validation

Support rules such as:
- Show a field only when another field has a specified value.
- Make a field required only when a condition is met.
- Show/hide sections based on answers.
- Enable/disable fields based on conditions.
- Validate dependencies and prevent circular rules.
- Display clear explanations when validation fails.

Rules must be evaluated consistently in web, desktop and offline modes.

### 7.6 Formula fields

Provide a safe, restricted expression engine. Do not execute arbitrary JavaScript, Python or SQL supplied through a form. Document supported operators, functions, data types, null behaviour, rounding and error handling. Formula results must be recalculated predictably and validated on both client and server. Detect circular dependencies and report them clearly.

### 7.7 Repeating sections

Support multiple entries for structures such as contacts, branches, facilities, employees or equipment. Allow add, edit, remove and reorder of entries, subject to permissions and validation. Each child entry must have stable identity and synchronize without replacing unrelated entries.

### 7.8 Relationship fields

Allow a form field to reference another permitted record, with search/select UI, relationship type and deletion behaviour. Prevent unauthorized cross-organization references. Define what happens if the linked record is archived or deleted.

### 7.9 Versioning and historical data

- Published versions are immutable.
- Editing a published form creates a new draft/version.
- Each company record retains the form version used to create or last migrate it.
- Existing values must remain readable when a field is renamed, archived or removed from the active form.
- Provide a controlled migration tool to move records to a newer form version, with preview, validation, rollback/backup and a migration report.
- Archiving a field hides it from new entry by default but preserves historical values.
- Permanent removal of a field must require dependency checks, explicit authorization and a clear warning about historical data impact.

### 7.10 Form acceptance tests

For every field type, demonstrate create/configure, preview, validation, save, edit, display, import/export, offline persistence, synchronization and application restart. A field type is not complete if it exists only in the library or only renders in one screen.

## 8. Interactive map and geographic data

### 8.1 Core map controls

Provide:
- Mouse-wheel zoom.
- Drag-to-pan.
- Zoom in/out buttons.
- Reset to default view.
- Fit all records / fit filtered records.
- Fullscreen.
- Scale indicator.
- North arrow.
- Coordinate display for cursor and selected feature.
- Map rotation and reset-to-north where supported.
- Layer control and basemap selection.
- Show/hide markers, labels, company list and overlays.
- Search and category/status filters.
- Measurement tools for distance and area, with units.
- Clear selection and return-to-selection actions.

If rotation is not supported by the chosen engine, state that clearly and propose the implementation approach; do not show a nonfunctional rotation control.

### 8.2 Markers and clustering

- Category-specific colors and icons.
- Optional marker labels.
- Selected marker visual highlight.
- Clustering at appropriate zoom levels.
- Spiderfy or an equivalent overlap-resolution interaction.
- Marker popup with concise summary and View Full Details/Edit actions.
- Support for large datasets through clustering, viewport loading and/or virtualization.
- Marker appearance must be configurable by authorized administrators.
- Marker color/icon must remain distinguishable and should not rely on color alone.

### 8.3 Map selection and bulk actions

Support:
- Select one marker.
- Multi-select markers.
- Select all visible/filtered records.
- Rectangle selection.
- Polygon/geographic-area selection if feasible.
- Clear selection.
- Bulk category/status change, archive and export, subject to permissions.
- Show selection count and provide a clear indication of which records are selected.

### 8.4 Layers and basemaps

Support user-visible layer management:
- Add/import layer.
- Enable/disable layer.
- Change order.
- Rename layer.
- Change opacity/style where format permits.
- Zoom to layer extent.
- View layer metadata.
- Remove layer from active map without deleting its source dataset.
- Delete a dataset only with permission and confirmation.

Support common basemap choices where licensing and connectivity permit. Identify attribution and licensing requirements. Do not cache or redistribute map tiles in violation of provider terms.

### 8.5 Saved filters and map views

Users should be able to save, name, edit, load and delete filter/map-view presets, including selected categories, statuses, form-field criteria, layer visibility and map extent where appropriate. Define whether saved views are personal or shared with the organization.

### 8.6 Offline geographic formats and map manager

The target formats requested are:
- MBTiles
- PMTiles
- GeoPackage
- GeoJSON
- GeoTIFF

Provide an Offline Map/Data Manager with:
- Browse available datasets.
- Import or install a dataset from a local file.
- Download map areas/zoom levels when an authorized online source and licensing allow it.
- Show dataset name, format, size, coverage/bounds, zoom levels, date/version and attribution.
- Show download/import progress, pause/resume where supported, cancel and retry.
- Activate/deactivate dataset.
- Delete local dataset with confirmation.
- Report storage usage and available space.
- Detect invalid/corrupt files and explain the error.
- Avoid duplicate downloads where possible.
- Make clear which regions and zoom levels are available offline.

Offline map support must be tested after disconnecting the network and restarting the application. GeoJSON overlays alone do not count as offline basemap/tile support.

## 9. Offline-first behaviour and synchronization

### 9.1 Offline capability

When a device is offline, users must be able to:
- Open the application after it has previously been installed/loaded.
- Sign in or resume an authorized offline session according to a documented security policy.
- View locally stored companies and their details.
- Search/filter local records.
- View downloaded map data and locally available layers.
- Create and edit records using locally available published forms.
- Save photos/documents locally where supported.
- Create/edit form drafts only if the product explicitly supports offline form administration; otherwise show the limitation.
- View pending sync operations and their status.
- Continue working without losing changes if the application closes or the device restarts.

Clearly distinguish offline-capable functions from online-only functions. Do not imply that server-side user administration, geocoding or remote data is available offline unless it is actually implemented.

### 9.2 Local persistence

- Web: IndexedDB.
- Desktop: SQLite.
- Store records, form definitions/versions, relevant lookup data, local attachments, sync queue, device metadata and synchronization checkpoints.
- Use atomic transactions for local data changes and their queue operations.
- Handle storage quota errors and provide a clear warning before data can be lost.
- Provide a documented local cache policy and a way to inspect storage usage.

### 9.3 Synchronization protocol

Each queued operation should include:
`operation_id`, `device_id`, `organization_id`, `entity_type`, `entity_id`, `operation_type`, `base_version`, `payload`, creation timestamp and attachment references/checksums where relevant.

Requirements:
- Idempotent push and pull.
- Incremental synchronization/checkpoints.
- Retry with backoff for transient failures.
- No silent data loss.
- No naive last-write-wins for conflicting edits.
- Merge changes to different fields where safe.
- Detect and present same-field conflicts.
- Preserve record and attachment relationships.
- Record sync outcome and server version.
- Allow user-initiated Sync Now.
- Configurable automatic sync interval and optional background sync where platform/browser support permits.
- Show last successful sync, pending count, failed count and conflict count.
- Allow retry of failed operations and detailed error inspection.

### 9.4 Conflict resolution

For each conflict show:
- Record identity and affected fields.
- Local value and server value.
- Last modified user/device/time where available.
- Base version and current versions.
- Actions such as Keep Local, Keep Server, or Merge/Review where supported.
- Confirmation before applying the resolution.
- Audit history of the resolution.

The system must not silently discard either version. Define conflict behaviour for delete-vs-edit, archive-vs-edit, relationship changes, repeating-section entries and attachment changes.

### 9.5 Attachment synchronization

Implement a durable binary attachment queue. Upload/download must be resumable or safely retryable, checksum-verified and linked to the correct record. A record must not be reported as fully synchronized while required attachments remain pending. Show attachment sync status separately where useful.

## 10. Import and export

### 10.1 Supported formats

Required import/export formats:
- CSV
- XLSX
- JSON
- GeoJSON
- KML
- KMZ
- ZIP for complete backup/restore packages

### 10.2 Import wizard

Provide a complete multi-step import workflow:
1. Choose file and organization destination.
2. Detect file type and parse safely.
3. Preview rows/features and report parsing issues.
4. Map source columns/fields to standard company fields and custom form fields.
5. Configure coordinate columns/order and coordinate reference system where applicable.
6. Select category/status defaults and form version.
7. Validate required fields, data types, coordinates and relationships.
8. Detect duplicates using configurable matching rules (for example unique ID, name plus address, email, telephone or other selected fields).
9. Choose duplicate handling: skip, update, create as separate, or review individually.
10. Preview final changes and counts.
11. Confirm and execute in a transaction or documented batch strategy.
12. Display success, skipped, duplicate, failed and warning counts.
13. Provide downloadable error report and rollback/recovery approach for partial failure.

Do not silently discard unsupported columns. Offer mapping to custom fields or include them in a clearly identified import report.

### 10.3 Export wizard

Allow export of:
- All permitted records.
- Current filtered results.
- Selected records.
- One or more categories/statuses.
- Relevant attachments where supported.
- Coordinates and selected custom fields.

Provide format-specific options, field selection, coordinate format, file naming and export summary. Enforce permissions and protect sensitive fields. Large exports should run as jobs with progress and a downloadable result.

## 11. Attachments and media

Support company logos, photographs and general documents:
- Upload, preview, download, replace and remove (subject to permissions).
- Multiple photos per company/location.
- Thumbnail generation and full-size lightbox.
- File name, MIME type, size, checksum, upload date and uploader.
- Configurable file size/count/type limits.
- Malware scanning or a documented server-side file safety strategy for production.
- Secure storage and access control.
- Offline local viewing for files already downloaded.
- Offline additions queued for upload.
- Missing/corrupt attachment detection during backup restore and sync.
- Deleting a company must not unexpectedly orphan files; define retention and cleanup rules.

## 12. Categories, statuses, labels and marker styles

Authorized administrators must be able to:
- Create, rename, edit, reorder, deactivate/archive and restore categories.
- Set category color, marker icon and optional description.
- Create and manage statuses and status colors.
- Define default category/status for new records.
- Prevent deletion of a category/status that is still in use unless records are reassigned or an authorized migration is performed.
- Search and filter by category/status.
- Configure which categories appear in legends and map filters.

Archiving a category must preserve historical record associations. Permanent deletion must check dependencies.

## 13. Settings and configuration centre

Provide a dedicated Settings area with sections and persistent settings:

### 13.1 General
- Organization profile and branding.
- Language and regional preferences.
- Time zone, date/time and number formats.
- Default landing page.
- Default organization/map view.

### 13.2 Appearance
- Light/dark/system theme.
- Sidebar behaviour.
- Density and table display preferences.
- Map marker label visibility and default styles.
- Accessible contrast and text sizing options where feasible.

### 13.3 Map
- Default center and zoom.
- Default basemap.
- Marker and cluster preferences.
- Labels on/off.
- Scale and coordinate display.
- Measurement units.
- Rotation behaviour.
- Default visible layers.
- Saved-view sharing policy.

### 13.4 Company and data
- Default category/status.
- Company list columns.
- Required standard fields.
- Duplicate-detection defaults.
- Archive retention policy.
- Record numbering/ID display policy.

### 13.5 Forms
- Default form for new records.
- Form publishing permissions.
- Field naming and validation policies.
- Historical form-version display.
- Migration permissions.

### 13.6 Offline and storage
- Offline cache policy.
- Storage usage and quota warnings.
- Local attachment retention.
- Offline map dataset management.
- Clear-cache action with safeguards that distinguish disposable cache from unsynchronized user data.

### 13.7 Synchronization
- Automatic sync on/off.
- Sync interval.
- Retry policy.
- Wi-Fi-only option where supported.
- Attachment sync behaviour.
- Last sync and error history.

### 13.8 Backup and restore
- Backup creation and download.
- Backup schedule/retention if server hosting supports it.
- Restore permissions.
- Backup validation and restore preview.
- Restore destination and replace/merge policy.

### 13.9 Notifications
- Sync success/failure.
- Conflict alerts.
- Import/export completion.
- Storage warnings.
- Administrative/security events.

### 13.10 Security
- Session timeout.
- Password policy.
- User invitation policy.
- Role/permission management.
- Audit retention/export.
- Optional MFA and security enhancements.

All settings must persist across restart and synchronize at the correct scope (user, device or organization). Document which settings are local-only and which are organization-wide. Unsaved settings must not be presented as saved.

## 14. Backup, restore and data portability

### 14.1 Complete backup contents

A complete organization backup should include, as applicable:
- Manifest with schema/version, creation time, organization identity and counts.
- Organization profile and settings.
- Companies and all standard/custom values.
- Forms, sections, fields, field rules and all published form versions.
- Categories, statuses and marker styles.
- Attachments metadata and binary files.
- Map datasets/layer metadata; include actual map files only where package size/licensing permits and user selects them.
- Users/membership/role configuration as allowed by security policy; never export password hashes or secrets unless a formally approved secure migration process requires it.
- Relevant audit history.
- Relationships and repeating-section data.
- Coordinate and source metadata.

### 14.2 Restore workflow and safeguards

Restore must:
- Validate archive structure, manifest and supported schema version.
- Reject path traversal, unsafe filenames and unexpected executable content.
- Verify file sizes and checksums.
- Detect missing, duplicate or corrupt attachments.
- Preview organization identity, record counts, versions and conflicts before execution.
- Offer a safe restore-to-new-organization option and a separately protected replace/merge option.
- Require explicit confirmation and appropriate permissions.
- Run transactionally or use a staged process with rollback/recovery.
- Produce a restore report.
- Preserve relationships and attachment links.
- Never silently overwrite a live organization.
- Record the restore in the audit log.

The developer-provided document reports that ZIP restore currently restores forms, companies and binary attachments. That is not sufficient evidence of a complete organization restore until all required backup components and relationships are tested.

## 15. Audit history and record history

Record important events, including:
- Login/security events where appropriate.
- Organization/user/role changes.
- Company create, edit, archive, restore and permanent delete.
- Form and field create/edit/publish/archive/restore.
- Category/status changes.
- Import/export jobs.
- Backup and restore.
- Sync operations and conflict resolutions.
- Map dataset changes and settings changes.

Audit entries should include actor, organization, action, entity type/ID, timestamp, device/source and relevant change summary. Sensitive secrets and unnecessary personal data must not be logged. Audit history should be read-only to ordinary users and exportable only with permission.

Company history should show record versions and meaningful changes where available. The system must distinguish audit events from the current record state.

## 16. Archive, removal and permanent deletion policy

Use non-destructive archive as the default removal action.

### 16.1 Archive
- Removes the item from normal active views while preserving data.
- Retains historical field values, attachments and relationships.
- Records who archived it and when.
- Allows authorized restoration.

### 16.2 Restore
- Returns the item to active use.
- Revalidates dependencies and permissions.
- Does not overwrite newer data without warning.

### 16.3 Permanent deletion
- Separate action from Archive.
- Requires a dedicated permission and explicit confirmation.
- Must show what related data will be affected.
- Must check references, relationships, form versions, attachments, audit/retention obligations and synchronization state.
- Must block deletion or require an approved reassignment/retention process when dependencies exist.
- Must not permanently delete unsynchronized local changes without warning and a recovery path.
- Must be auditable.

Apply the same policy to companies, forms, fields, categories, map datasets, users and attachments, with entity-specific dependency rules.

## 17. API and data model requirements

### 17.1 API

Retain the versioned `/api/v1` API and provide complete OpenAPI documentation. The developer-provided endpoint list is a baseline, not necessarily a complete contract.

Document endpoints, HTTP methods, authentication, permission requirements, request/response schemas, pagination, filtering, sorting, validation errors, status codes, idempotency and rate limits.

API areas must cover:
- Authentication and user profile.
- Organizations and memberships.
- Roles and permissions.
- Forms, versions, sections, fields, rules and migrations.
- Companies, search, nearby/spatial queries, history, archive/restore.
- Attachments and secure download.
- Categories and statuses.
- Map datasets/layers.
- Import analysis, mapping, validation, execution and job status.
- Export job creation/status/download.
- Sync push, pull, acknowledgements, status, checkpoints and conflicts.
- Backup, validation, restore preview and restore execution.
- Audit logs and settings.

### 17.2 Data model

The developer's current table list includes organizations, users, roles, organization_members, forms, form_versions, companies, attachments, map_datasets, sync_operations, conflict_records and audit_logs.

Expand/document the complete relational model as required, including:
- organization_members and explicit role/permission assignment tables.
- permissions, role_permissions, user_roles and optional user_permission_overrides.
- form_sections, form_fields, field_options, field_rules and field_dependencies.
- company categories and statuses.
- company field values or a documented JSON storage design keyed by stable field UUID.
- repeating-section entries and relationship records.
- devices, sync checkpoints and record versions.
- import/export jobs and reports.
- map layers and user map preferences.
- backup/restore jobs and attachment metadata.

Provide an ER diagram, migration strategy, indexes, uniqueness constraints, foreign keys, deletion policies and tenant-isolation strategy. Spatial fields and indexes must use PostGIS in production.

## 18. Error handling and user feedback

Provide consistent error codes and human-readable messages. At minimum cover:
- Authentication required / session expired.
- Permission denied.
- Validation failure.
- Required field missing.
- Field/form version not found or conflict.
- Duplicate record.
- Invalid coordinates.
- Unsupported file format / file too large.
- Import partial failure.
- Sync conflict / sync unavailable.
- Network unavailable.
- Storage full / quota exceeded.
- Database or backup failure.
- Attachment missing/corrupt.
- Organization mismatch.
- Restore validation failure.

For every error, explain what happened, what data was saved or not saved, and what the user can do next. Never report success when an operation only partially completed.

## 19. Performance, accessibility and reliability

The following are proposed product acceptance targets and should be measured on documented reference hardware and realistic datasets:
- Application startup target under 5 seconds on supported reference hardware.
- Local company search target under 500 ms for the agreed test dataset.
- Local save target under 1 second for ordinary records, excluding large file transfer.
- Smooth map interaction, with a target near 60 FPS on supported hardware where feasible.
- Map must remain usable with at least 10,000 records in the test dataset using clustering/viewport strategies.
- Support at least 100,000 company records in the database test dataset, with documented performance.
- Avoid blocking the UI during large imports, exports, syncs or backups.
- Show progress and allow cancellation where safe.

Accessibility:
- Keyboard navigation for forms, menus, dialogs and key map/list actions.
- Visible focus states.
- Labels and accessible names for controls.
- Clear validation and status messages.
- Do not use color as the only indicator.
- Reasonable contrast and scalable text.

Reliability:
- No loss of saved local changes after application restart.
- Recoverable interrupted import/restore operations.
- Integrity checks for attachments and backup packages.
- Automated database migrations with backup/recovery guidance.
- Logs sufficient for debugging without leaking secrets.

## 20. Testing and acceptance plan

The developer-provided baseline reports 7/7 backend pytest tests passing and a successful frontend production build. These are useful baseline checks but do not constitute full product acceptance.

Provide automated unit, API, integration, end-to-end, security, performance and offline tests.

### 20.1 Mandatory end-to-end scenarios

1. Create an organization and configure its profile.
2. Create users, assign roles and verify permission restrictions.
3. Create a form with every required field type.
4. Configure validation, conditional visibility, formula, relationship and repeating section.
5. Publish a form and verify immutable version behaviour.
6. Register a company using the form.
7. Select coordinates on the map and manually enter coordinates; verify correct WGS84 values.
8. Add photos and documents; view, replace and remove according to permissions.
9. Open the company from the map marker and from the company list; verify all details.
10. Search, filter, sort, save a filter and reload it.
11. Select multiple companies and perform authorized bulk actions.
12. Archive and restore a company; verify historical values and attachments remain.
13. Import each supported format, map fields, detect duplicates and review errors.
14. Export all, filtered and selected records to each supported format.
15. Disconnect the network, restart the application and verify locally stored records/forms/attachments/maps remain available.
16. Create and edit records offline; verify the durable queue.
17. Reconnect and synchronize; verify idempotency and attachment transfer.
18. Create a genuine concurrent-edit conflict and test Keep Local, Keep Server and merge/review behaviour.
19. Install and use each supported offline map format; verify coverage and zoom levels offline.
20. Create a complete ZIP backup; inspect its contents and checksums.
21. Restore to a new organization and verify all supported data, relationships and attachments.
22. Test replace/merge restore safeguards and rollback.
23. Verify audit records for administrative and data-changing actions.
24. Attempt unauthorized API requests directly and confirm denial.
25. Verify organization A cannot read or modify organization B data.
26. Test desktop installer, first launch, offline use, update and uninstall/reinstall behaviour.
27. Test storage-full, network interruption, malformed files, corrupt attachments and interrupted operations.

### 20.2 Evidence required

For each feature marked complete, provide:
- Short demonstration or screenshots/video.
- Automated test name and result.
- Relevant API/schema documentation.
- Known limitations.
- Confirmation of online/offline behaviour.
- Confirmation of permission requirements.

Do not mark a feature complete solely because a button, endpoint, field type or menu item exists.

## 21. Deployment, installation and maintenance

### 21.1 Web
- Production build and deployment instructions.
- HTTPS configuration.
- Backend hosting and database provisioning.
- Static asset hosting and Service Worker update strategy.
- Environment configuration and secrets management.
- Database migration and backup schedule.
- Monitoring, logging and error reporting.

### 21.2 Desktop
- Build and package Tauri applications for Windows, macOS and Linux.
- Provide signed installers where applicable.
- Document minimum OS/hardware requirements.
- Include local SQLite database setup and migrations.
- Define app update strategy and safe database migration.
- Ensure uninstall/reinstall does not unexpectedly erase user data.
- Document where local databases, attachments and offline map files are stored and how users can back them up.

### 21.3 Documentation and handover
Deliver:
- User manual.
- Administrator manual.
- Developer/technical setup guide.
- API/OpenAPI documentation.
- Database ER diagram and migration guide.
- Offline map installation guide.
- Backup and restore guide.
- Troubleshooting guide.
- Release notes and known limitations.
- Source code and build/deployment instructions.
- Test report and acceptance evidence.

## 22. Developer-reported implementation baseline (from supplied document)

The developer's document dated 2026-11-20 reports the following. These statements are reproduced as reported status and must be verified against the acceptance plan above.

### Reported implemented/tested
- React/TypeScript/Tailwind/Vite frontend.
- PWA Service Worker and IndexedDB.
- Leaflet and marker clustering.
- FastAPI backend and `/api/v1`.
- Company management, interactive map, company details panel and coordinate picker.
- Attachments/photo gallery and documents.
- Dynamic form library listing 20 types and form versioning/field archival.
- IndexedDB offline queue and Sync Centre/conflict resolution.
- CSV, JSON, GeoJSON, XLSX, KML and KMZ import/export.
- JSON and ZIP backup endpoints.
- Organization-scoped RBAC and multi-organization isolation.
- Audit logs.
- Seven backend pytest tests passing and frontend build with zero TypeScript/Vite errors.

### Reported partially implemented or pending
- Tauri desktop packaging/installers.
- PostgreSQL/PostGIS migration; SQLite is currently active in the reported sandbox.
- MBTiles, PMTiles, GeoPackage and GeoTIFF offline map/tile serving.
- Drag-and-drop form field ordering.
- Safe formula evaluation engine.
- Repeating-section sub-table UI.
- Complete import column-mapping wizard and configurable duplicate-detection UI.
- Background attachment binary synchronization.
- Configurable automatic sync interval.
- Category and marker-style administration UI.
- Map rotation plugin.
- Saved filter presets.
- Storage quota management.

### Items requiring explicit verification despite being reported as implemented
- Whether every listed field type works end-to-end in create, edit, validation, persistence, restart, offline mode, sync and import/export.
- Whether PWA caching covers only the app shell or also the records, forms, attachments and maps the user expects to access offline.
- Whether ZIP restoration restores every item included in the archive, not just forms, companies and binary attachments.
- Whether restore is transactional, checksums are validated, unsafe ZIP paths are rejected and the user can preview the restore.
- Whether sync handles attachments, delete/edit conflicts, repeated entries and interrupted uploads safely.
- Whether API permissions are enforced on every route and every organization-owned resource.
- Whether audit logs cover all required administrative and destructive actions.
- Whether import parsing is accompanied by mapping, validation, duplicate handling, execution report and recovery.
- Whether the desktop application is actually packaged, installable and tested on all target operating systems.

## 23. Prioritized implementation plan

The developer should estimate and report each item, but should not remove lower-priority requirements from the agreed scope.

### Priority 1 — Verify and complete existing core
1. End-to-end verification of all 25 field types and advanced form behaviours.
2. Complete company registration/details/list workflows and all permissions.
3. Complete import wizard including mapping, validation, duplicate handling and reports.
4. Complete archive/restore/permanent-delete safeguards.
5. Verify PWA offline data persistence across restart, not just app-shell caching.
6. Verify full backup contents and safe restore.
7. Verify sync reliability, including attachment queue and conflict scenarios.

### Priority 2 — Core production capabilities
1. Offline map manager and MBTiles/PMTiles/GeoPackage/GeoTIFF support.
2. Configurable auto-sync and robust background attachment sync.
3. Saved map filters/views, category/status administration and marker-style editor.
4. Map rotation/north arrow and remaining map controls.
5. Storage quota and offline cache management.
6. Complete settings centre and persistent preferences.

### Priority 3 — Production infrastructure and release
1. PostgreSQL + PostGIS migration and spatial indexing.
2. Tauri desktop builds/installers for Windows, macOS and Linux.
3. Production security hardening, monitoring and operational documentation.
4. Performance, accessibility, recovery and cross-platform testing.
5. User/admin manuals and final handover.

## 24. Required developer response and deliverables

Please review this entire document and respond with:

1. **Scope confirmation:** confirm each section is included in the project scope, or identify any proposed exception with a reason and impact.
2. **Feature-by-feature status:** Completed and verified / Implemented but not verified / Partially implemented / Not implemented / Not applicable.
3. **Evidence:** link or attach test results, screenshots, demos, API docs and schema/ER diagrams.
4. **Implementation plan:** tasks, dependencies, estimated effort and target delivery dates.
5. **Technical decisions:** document any proposed changes to the architecture or behaviour before implementation.
6. **Known limitations and risks:** especially offline data availability, map licensing/coverage, sync conflicts, backup completeness and tenant isolation.
7. **Acceptance confirmation:** identify the tests that will be used to demonstrate each requirement.

**Final instruction:** Treat this document as the full requested product scope. The developer's current implementation status is a progress report, not a reduction of the requirements. Do not omit, downgrade or mark a feature complete without the corresponding working implementation and acceptance evidence. If a requirement is technically infeasible or needs a design decision, explain the issue and propose alternatives for approval before changing the scope.


---

# PART 2 — SOURCE ANNEX: DETAILED INTERFACE CONTROLS AND FULL REQUIREMENTS

The following annex reproduces the corresponding supplied source specification in full. It is retained for detailed control inventories, implementation notes, status reporting, and traceability. Repeated requirements are intentional; consult Part I for the consolidated master structure and use this annex to ensure no source-specific detail is overlooked.


# 1. GLOBAL APPLICATION BUTTONS

Provide consistent global actions where appropriate:

- Home / Dashboard.
- Back.
- Forward.
- Refresh.
- Save.
- Save and Close.
- Cancel.
- Edit.
- View.
- Add New.
- Duplicate.
- Archive.
- Restore.
- Delete.
- Search.
- Filter.
- Clear Filters.
- Sort.
- Select All.
- Deselect All.
- Select Multiple.
- Export.
- Import.
- Print.
- Download.
- Upload.
- Copy.
- Paste.
- Undo, where supported.
- Redo, where supported.
- Help.
- Close.
- Expand.
- Collapse.
- Fullscreen.
- Settings.

Do not display actions that the current user is not authorized to perform.

# 2. INPUT FIELDS AND FORM CONTROLS

Provide reusable input components throughout the application.

### Text input
- Single-line text.
- Multiline text.
- Password.
- Search.
- Email.
- Telephone.
- Website URL.

### Numeric input
- Integer.
- Decimal.
- Currency.
- Percentage.
- Minimum and maximum values.
- Increment/decrement controls where appropriate.

### Date and time
- Date picker.
- Time picker.
- Date and time picker.
- Date range selector.

### Selection controls
- Dropdown.
- Searchable dropdown.
- Multiple-choice dropdown.
- Checkbox.
- Radio buttons.
- Toggle switch.
- Multi-select list.
- Select All.
- Deselect All.

### Geographical controls
- Country selector.
- Region selector.
- City selector.
- Address input.
- Latitude input.
- Longitude input.
- Coordinate picker.
- Choose on Map button.

### File controls
- Upload photograph.
- Upload document.
- Upload multiple files.
- Replace file.
- Remove file.
- Preview file.
- Download file.

### General input functionality

Every input should support appropriate:

- Labels.
- Placeholders.
- Descriptions.
- Required/optional status.
- Validation.
- Error messages.
- Default values.
- Disabled state.
- Read-only state.
- Clear button.
- Character limits.
- Minimum and maximum values.

# 3. COMPANY MANAGEMENT BUTTONS

### Company list

- Add Company.
- View Details.
- Edit Company.
- Duplicate Company.
- Archive Company.
- Restore Company.
- Delete Company.
- Select Multiple.
- Select All.
- Deselect All.
- Bulk Edit.
- Bulk Categorize.
- Bulk Change Status.
- Bulk Archive.
- Bulk Export.
- Open on Map.

### Company registration and editing

- Save.
- Save and Add Another.
- Save as Draft.
- Cancel.
- Reset Form.
- Choose Location on Map.
- Clear Coordinates.
- Upload Logo.
- Upload Photograph.
- Add Photograph.
- Replace Photograph.
- Remove Photograph.
- Add Document.
- Replace Document.
- Remove Document.
- Add Contact.
- Remove Contact.
- Add Repeating Entry.
- Remove Repeating Entry.

### Company details

- Edit.
- Center on Map.
- Copy Coordinates.
- Copy Address.
- Open Website.
- Call.
- Send Email.
- Get Directions.
- View Photographs.
- View Documents.
- Download Attachments.
- View History.
- Archive.
- Restore.
- Delete, subject to permissions.

# 4. MAP CONTROL BUTTONS

Provide the following map controls:

### Navigation
- Zoom In.
- Zoom Out.
- Zoom to Selected Company.
- Fit All Companies.
- Reset Map View.
- Fullscreen.
- Return to Previous View.
- Rotate Left.
- Rotate Right.
- Reset North / Orientation.

### Display
- Show Markers.
- Hide Markers.
- Show Labels.
- Hide Labels.
- Show Clusters.
- Change Map Style.
- Show Company List.
- Hide Company List.
- Open Layers Panel.
- Close Layers Panel.

### Selection
- Select Company.
- Select Multiple Companies.
- Select All Visible.
- Clear Selection.
- Select by Rectangle.
- Select by Polygon.
- Select by Geographical Area.
- Open Selected Companies.

### Marker actions
- Add Company at Location.
- View Company.
- Edit Company.
- Center on Marker.
- Copy Coordinates.
- Open Company Details.

### Measurement tools
- Measure Distance.
- Measure Area.
- Clear Measurement.

### Map filters
- Apply Filters.
- Clear Filters.
- Save Filter.
- Load Filter.
- Edit Filter.
- Delete Filter.

# 5. DYNAMIC FORM BUILDER BUTTONS

### Form actions
- Create Form.
- Rename Form.
- Edit Form.
- Duplicate Form.
- Preview Form.
- Save Draft.
- Publish Form.
- Unpublish, if supported by versioning rules.
- View Version History.
- Compare Versions.
- Archive Form.
- Restore Form.

### Field actions
- Add Field.
- Edit Field.
- Rename Field.
- Duplicate Field.
- Move Field.
- Reorder Field.
- Delete Field from Draft.
- Archive Field.
- Restore Field.
- Configure Validation.
- Configure Conditions.
- Configure Default Value.

### Section actions
- Add Section.
- Rename Section.
- Reorder Section.
- Move Fields.
- Duplicate Section.
- Collapse Section.
- Expand Section.
- Archive Section.

### Advanced configuration
- Add Repeating Section.
- Add Formula.
- Configure Relationship.
- Add Dropdown Option.
- Edit Dropdown Option.
- Remove Dropdown Option.
- Preview Conditional Logic.
- Test Formula.

Important: removing a field from a draft must not automatically delete historical values from published forms or existing company records.

# 6. CATEGORY AND STATUS MANAGEMENT

Provide:

- Add Category.
- Edit Category.
- Rename Category.
- Change Color.
- Select Icon.
- Preview Marker.
- Reorder Category.
- Archive Category.
- Restore Category.
- Delete Category when safe.

For company statuses:

- Add Status.
- Edit Status.
- Rename Status.
- Change Status Color.
- Reorder Status.
- Archive Status.
- Restore Status.

Require reassignment or another safe resolution when deleting a category or status that is still in use.

# 7. ORGANIZATION MANAGEMENT TOOLS

Create a dedicated Organization Management section.

### Organization actions
- Create Organization.
- Edit Organization.
- View Organization.
- Change Organization Logo.
- Change Organization Name.
- Edit Organization Details.
- Manage Organization Members.
- Invite Members.
- Remove Members.
- Deactivate Organization.
- Reactivate Organization.
- Archive Organization.

### Organization information fields
- Organization Name.
- Organization Logo.
- Registration Number.
- Organization Type.
- Country.
- Region.
- City.
- Address.
- Telephone.
- Email.
- Website.
- Description.
- Default Language.
- Time Zone.
- Date Format.
- Currency.

### Organization administration
- Manage Users.
- Manage Roles.
- Manage Permissions.
- Manage Categories.
- Manage Forms.
- Manage Map Settings.
- Manage Storage.
- Manage Backups.
- View Organization Activity.

Organization deletion must require special authorization and explicit confirmation. Provide an appropriate export and retention process before permanent deletion.

# 8. USER AND PERMISSION MANAGEMENT

Provide:

- Add User.
- Invite User.
- Edit User.
- View User.
- Change Role.
- Assign Permissions.
- Remove Role.
- Activate User.
- Deactivate User.
- Suspend Access.
- Reactivate Access.
- Reset Password through a secure process.
- Revoke Sessions.
- Remove User from Organization.

### User input fields
- First Name.
- Last Name.
- Email.
- Telephone.
- Profile Photograph.
- Organization.
- Role.
- Account Status.
- Preferred Language.

### Role management
- Create Role.
- Rename Role.
- Duplicate Role.
- Edit Permissions.
- Assign Users.
- Remove Users.
- Archive Role.
- Restore Role.

Permissions must be enforced by the backend, not just hidden in the interface.

# 9. SETTINGS SECTION

Create a comprehensive Settings screen with organized categories.

### General Settings
- Application Name.
- Application Logo.
- Organization Details.
- Default Language.
- Time Zone.
- Date Format.
- Number Format.
- Currency.
- Default Landing Page.

### Appearance
- Light Mode.
- Dark Mode.
- System Theme.
- Accent Color.
- Sidebar Collapsed / Expanded.
- Map Panel Layout.
- Table Density.
- Font Size, where supported.

### Map Settings
- Default Map Style.
- Default Zoom.
- Default Map Position.
- Default Marker Size.
- Default Marker Labels.
- Default Clustering.
- Default Coordinate Format.
- Default Map Layers.
- Default Measurement Units.

### Company Settings
- Default Category.
- Default Status.
- Registration Number Rules.
- Required Company Fields.
- Duplicate Detection Rules.
- Default Company List Columns.

### Form Settings
- Default Form.
- Field Validation Defaults.
- Form Versioning.
- Conditional Logic.
- Repeating Section Settings.

### Offline Settings
- Enable Offline Mode.
- Automatic Cache Management.
- Offline Storage Limits.
- Attachment Storage.
- Offline Map Storage.
- Clear Cached Assets.
- View Storage Usage.

### Synchronization Settings
- Automatic Synchronization On/Off.
- Synchronization Interval.
- Synchronize Attachments.
- Retry Failed Operations.
- Conflict Notification.
- Manual Sync.

### Backup Settings
- Create Backup.
- Restore Backup.
- Download Backup.
- Backup History.
- Backup Verification.
- Retention Settings.

### Notification Settings
- Synchronization Notifications.
- Conflict Notifications.
- Import/Export Notifications.
- Backup Notifications.
- Storage Warnings.
- Administrative Notifications.

### Security Settings
- Password Policy.
- Session Management.
- Login Security.
- User Permissions.
- Active Sessions.
- Audit History.

All settings must be saved persistently and applied to the correct organization or user.

# 10. IMPORT AND EXPORT ACTIONS

Provide:

- Select File.
- Upload File.
- Analyze File.
- Map Columns.
- Preview Records.
- Validate Records.
- Detect Duplicates.
- Confirm Import.
- Cancel Import.
- Retry Failed Import.
- Download Error Report.
- Export All.
- Export Selected.
- Export Filtered.
- Select Format.
- Download Export.
- View Import History.
- View Export History.

Supported formats must include CSV, XLSX, JSON, GeoJSON, KML and KMZ.

# 11. OFFLINE MAP MANAGEMENT ACTIONS

Provide:

- Import Map Dataset.
- Download Dataset, where licensing permits.
- Add Layer.
- Remove Layer.
- Enable Layer.
- Disable Layer.
- View Coverage.
- View Dataset Information.
- Update Dataset.
- Replace Dataset.
- Delete Dataset.
- Clear Unused Map Storage.
- View Storage Usage.
- Cancel Download.
- Retry Failed Import.

# 12. SYNCHRONIZATION ACTIONS

Provide:

- Sync Now.
- Pause Synchronization.
- Resume Synchronization.
- Retry Failed Operations.
- View Pending Operations.
- View Failed Operations.
- View Conflicts.
- Compare Versions.
- Resolve Conflict.
- View Synchronization History.

Do not allow users to clear pending operations without an appropriate data-loss warning and authorization.

# 13. BACKUP AND RESTORE ACTIONS

Provide:

- Create Backup.
- Download Backup.
- View Backup Contents.
- Verify Backup.
- Restore Backup.
- Restore to New Organization, where supported.
- Restore Existing Organization.
- Cancel Restoration.
- View Restoration History.
- Download Restoration Report.

Protect against accidental replacement of existing organizational data.

# 14. AUDIT AND HISTORY ACTIONS

Provide:

- View Activity.
- Search Activity.
- Filter by User.
- Filter by Date.
- Filter by Action.
- View Record History.
- Compare Versions.
- Export Audit Report.

Audit records must be protected against unauthorized modification.

# 15. SELECTION, REMOVAL AND DELETION RULES

Implement consistent behavior across the application.

### Selection
- Single selection.
- Multiple selection.
- Select All.
- Deselect All.
- Invert Selection, where useful.
- Select by filter.
- Select by geographical area.

### Removal
- Remove from current selection.
- Remove from a draft.
- Remove a layer.
- Remove an attachment.
- Remove a user from an organization.

### Archiving
Use archiving as the normal non-destructive removal method for companies, categories, forms and other historical business records.

### Permanent deletion
Provide permanent deletion only where appropriate and authorized.

Before deletion:
- Check dependencies.
- Identify affected records.
- Explain what will happen.
- Require explicit confirmation.
- Record the action in the audit history.

Never permanently delete historical company values simply because a field or form has been archived.

# 16. COMMON INTERACTION REQUIREMENTS

Every relevant screen must support:

- Search.
- Filtering.
- Sorting.
- Selection.
- Clearing selections.
- Adding.
- Editing.
- Saving.
- Canceling.
- Archiving.
- Restoring.
- Deleting, where authorized.
- Exporting.
- Importing, where applicable.

Provide confirmation dialogs for important actions and clear success or failure messages.

Use consistent keyboard shortcuts where appropriate, without interfering with normal text entry or accessibility.

# 17. FINAL IMPLEMENTATION REQUIREMENTS

Please ensure:

1. Every button performs its advertised action.
2. Every input field saves and validates its value.
3. Every dropdown and selection control works.
4. All settings persist after restarting the application.
5. Actions respect user and organization permissions.
6. Data changes are saved correctly in the local or central database.
7. Offline-supported actions remain available without internet.
8. Pending offline changes synchronize safely.
9. Destructive actions are protected.
10. All major actions are tested.




1. GENERAL APPLICATION LAYOUT

Use a consistent application layout throughout GeoCorp GIS.

Main navigation

Provide a collapsible left-hand navigation sidebar containing:

1. Dashboard.
2. Interactive Map.
3. Companies.
4. Company Categories.
5. Forms.
6. Form Builder.
7. Map Data / Offline Maps.
8. Import / Export.
9. Synchronization Centre.
10. Users and Permissions.
11. Backup and Restore.
12. Audit History.
13. Settings.
14. Help and Documentation.

At the bottom of the sidebar, display the logged-in user, organization, profile access, and logout.

Top navigation bar

Include:

- Application logo and GeoCorp GIS name.
- Current organization selector, where permitted.
- Global company search.
- Online / Offline indicator.
- Synchronization status.
- Notifications.
- User profile menu.
- Settings shortcut.

General design requirements

- Professional, clean and modern interface.
- Consistent typography, spacing, icons and buttons.
- Light and dark appearance options.
- Responsive desktop, tablet and mobile layouts.
- Clear loading indicators and progress messages.
- Confirmation before destructive actions.
- Clear success, warning and error notifications.
- Consistent forms, tables, filters and dialogs.
- Accessible keyboard navigation and readable contrast.
- All interface controls must perform their intended actions.

The interface must respect user roles and permissions. Users should not see administrative actions they are not authorized to perform.

2. LOGIN AND ORGANIZATION ACCESS SCREEN

Include:

- GeoCorp GIS logo.
- Email / username.
- Password.
- Show / hide password.
- Remember session option where appropriate.
- Login button.
- Password recovery.
- Organization selection where applicable.
- Clear authentication error messages.
- Offline login for previously authenticated and authorized devices, subject to secure session rules.

Provide secure logout and session-expiration handling.

3. DASHBOARD SCREEN

The dashboard should provide an overview of the organization's company information.

Summary cards

Display:

- Total companies.
- Active companies.
- Inactive companies.
- Archived companies.
- Company categories.
- Companies added recently.
- Companies requiring attention, if applicable.
- Pending synchronization operations.

Dashboard content

Include:

- Recently added companies.
- Recently modified companies.
- Company distribution by category.
- Company distribution by status.
- Geographic distribution summary.
- Recent activities.
- Synchronization status.
- Quick actions.

Quick actions

- Add Company.
- Open Map.
- View Companies.
- Create Form.
- Import Data.
- Export Data.
- Manage Offline Maps.

Allow users to customize dashboard widgets where practical.

4. INTERACTIVE MAP SCREEN

This is one of the main screens of GeoCorp GIS and should receive particular attention.

4.1 Main map area

Display:

- Company markers.
- Marker clusters.
- Company names or labels.
- Category-based marker colors.
- Status-based marker styles.
- Multiple geographical layers.
- Map scale.
- North arrow.
- Current coordinates.
- Zoom controls.
- Fullscreen control.
- Map orientation controls where supported.

4.2 Map toolbar

Include:

- Search.
- Zoom in / out.
- Reset map view.
- Fit all companies.
- Fullscreen.
- Rotation / reset orientation.
- Toggle company labels.
- Toggle company markers.
- Layer visibility.
- Map style selection.
- Measurement tools where supported.
- Selection tools.

4.3 Map layers panel

Allow users to:

- View available layers.
- Enable or disable layers.
- Change layer order where appropriate.
- Adjust opacity where supported.
- View layer information.
- Identify offline availability.

4.4 Company filters panel

Provide filters for:

- Company name.
- Category.
- Status.
- Country.
- Region.
- City.
- Custom form fields.
- Other available company attributes.

Allow multiple filters simultaneously.

Include Save Filter, Load Filter, Edit Filter and Delete Filter.

4.5 Marker interaction

When the user clicks a company marker:

- Highlight the selected marker.
- Display a compact company popup.
- Show company name, category and status.
- Provide View Full Details and Edit actions.

When multiple companies occupy the same coordinates, display a selectable company list or spiderfy the markers.

4.6 Map and company list synchronization

Provide an optional company list alongside the map.

Selecting a company in the list must highlight its marker.

Selecting a marker must identify the corresponding company in the list.

Both views must use the same active filters.

4.7 Offline map indication

Clearly display:

- Online or offline status.
- Available offline map coverage.
- Areas without downloaded map coverage.
- Active offline map datasets.

The map must remain usable with downloaded data when internet access is unavailable.

5. COMPANY LIST SCREEN

Create a dedicated company management screen.

Table columns

Include configurable columns such as:

- Company name.
- Category.
- Registration number.
- Status.
- Country.
- Region.
- City.
- Telephone.
- Email.
- Last modified.
- Synchronization status.

Toolbar

Include:

- Add Company.
- Search.
- Filters.
- Column selection.
- Sorting.
- Import.
- Export.
- Refresh.

Table functionality

Allow users to:

- Open company details.
- Edit a company.
- Archive a company.
- Restore an archived company, subject to permissions.
- Select multiple companies.
- Perform permitted bulk actions.
- Change page size.
- Navigate between pages.
- Save preferred table columns and filters.

Provide clear indicators for archived, unsynchronized and conflicted records.

6. COMPANY REGISTRATION AND EDITING SCREEN

Use a structured form with clear sections or tabs.

Section A – General Information

- Company name.
- Company category.
- Registration number.
- Company status.
- Description.
- Establishment date.
- Tags.

Section B – Contact Information

- Telephone.
- Email.
- Website.
- Contact person.
- Additional contacts.

Section C – Address and Location

- Country.
- Region.
- City.
- Street.
- Building number.
- Postal code.
- Latitude.
- Longitude.

Include a Choose Location on Map button.

The map picker must allow the user to click a location and automatically populate WGS84 coordinates.

Section D – Photographs and Documents

- Company logo.
- Main photograph.
- Additional photographs.
- Document attachments.
- Upload and replace controls.
- File previews where supported.

Section E – Custom Fields

Automatically display the fields belonging to the published form version assigned to the company.

Support conditional fields, repeating sections, calculated fields and validation.

Section F – Internal Information

- Internal notes.
- Tags.
- Relevant administrative information, subject to permissions.

Form buttons

- Save.
- Save and Add Another.
- Cancel.
- Save as Draft, if supported.

Clearly identify required fields and validation errors.

7. COMPANY INFORMATION SCREEN / DETAILS PANEL

Display the selected company in a complete, organized information panel.

Header

- Company logo.
- Company name.
- Category.
- Status.
- Registration number.

Information sections

- General information.
- Contact details.
- Address and geographical coordinates.
- Custom form fields.
- Repeating information.
- Internal notes, subject to permissions.

Photographs

Provide:

- Thumbnail gallery.
- Full-size image viewer.
- Previous / next image navigation.
- Upload.
- Replace.
- Reorder.
- Remove, subject to permissions.

Documents

Display:

- Document name.
- File type.
- File size.
- Upload date.
- Download or open action.
- Replace or remove action, subject to permissions.

Actions

- Edit.
- Center on Map.
- Copy Coordinates.
- Open Website.
- Call.
- Send Email.
- Directions, where available.
- Archive.
- Restore, where authorized.
- View History.

Display synchronization status and last modification information.

8. COMPANY CATEGORIES AND STATUSES SCREEN

Provide category management.

Display:

- Category name.
- Description.
- Marker color.
- Marker icon.
- Number of associated companies.
- Status.
- Last modified.

Actions:

- Create category.
- Edit category.
- Rename.
- Change marker color.
- Change marker icon.
- Reorder.
- Archive.
- Restore.

Allow authorized administrators to configure company statuses and their visual styles.

Archiving a category must not silently delete its associated companies.

9. FORMS MANAGEMENT SCREEN

Display all organization forms.

Table columns

- Form name.
- Description.
- Version.
- Number of fields.
- Publication status.
- Created date.
- Last modified.

Actions

- Create Form.
- Open Form Builder.
- Edit Draft.
- Preview.
- Publish.
- Duplicate.
- Archive.
- View Version History.

Clearly distinguish draft forms from published forms.

10. DYNAMIC FORM BUILDER SCREEN

Use a professional three-panel layout.

Left panel – Field Library

Organize field types into categories:

**Basic fields**

- Short text.
- Long text.
- Integer.
- Decimal.
- Currency.
- Date.
- Time.
- Date and time.
- Yes / No.

**Selection fields**

- Dropdown.
- Multiple-choice dropdown.
- Rating.

**Contact and location**

- Email.
- Telephone.
- Website.
- Address.
- Geographic coordinates.

**Advanced fields**

- Image upload.
- File attachment.
- Formula / calculated field.
- Relationship field.
- Repeating section.

Centre panel – Form Canvas

Display the actual form structure.

Allow users to:

- Add fields.
- Drag and reorder fields.
- Create and reorder sections.
- Move fields between sections.
- Preview the form.
- Configure conditional visibility.
- Add repeating sections.

Right panel – Field Properties

Include:

- Field label.
- Internal field identifier.
- Field type.
- Description.
- Placeholder.
- Required / optional.
- Default value.
- Validation.
- Minimum / maximum.
- Dropdown options.
- Conditional rules.
- Formula configuration.
- Relationship configuration.

Builder toolbar

- Form name.
- Save Draft.
- Preview.
- Publish.
- Version History.
- Archive.

Preserve historical company data when forms or fields change.

11. MAP DATA AND OFFLINE MAP MANAGER SCREEN

Create a dedicated interface for managing geographical datasets.

Dataset table

Display:

- Dataset name.
- Format.
- Dataset type.
- Geographical coverage.
- Zoom levels.
- File size.
- Storage location.
- Offline availability.
- Last updated.

Supported formats

- MBTiles.
- PMTiles.
- GeoPackage.
- GeoTIFF.
- GeoJSON.

Actions

- Import Dataset.
- Add Layer.
- Remove Layer.
- Enable / Disable.
- Update Dataset.
- View Coverage.
- View Details.
- Manage Storage.

Import and download interface

Display:

- File selection.
- Dataset details.
- Import progress.
- Validation results.
- Storage requirements.
- Completion or error messages.

Provide a coverage map showing which geographical areas are available offline.

12. IMPORT AND EXPORT SCREEN

Divide this screen into two clear sections.

Import

Supported formats:

- CSV.
- XLSX.
- JSON.
- GeoJSON.
- KML.
- KMZ.

Provide:

- File selection.
- File analysis.
- Column mapping.
- Field mapping.
- Preview.
- Validation.
- Duplicate detection.
- Error reporting.
- Import confirmation.
- Import history.

Export

Allow users to export:

- All companies.
- Selected companies.
- Filtered companies.
- Company details and custom fields.
- Geographical coordinates.
- Supported attachments.

Provide the supported format selection.

Display export progress and completion messages.

13. SYNCHRONIZATION CENTRE SCREEN

Display the overall synchronization status.

Summary

- Online / Offline.
- Pending operations.
- Successfully synchronized records.
- Failed operations.
- Conflicts.
- Last successful synchronization.

Actions

- Sync Now.
- Retry Failed Operations.
- View Pending Items.
- View Conflicts.
- Resolve Conflicts.

Conflict resolution

Show a comparison of:

- Local version.
- Server version.
- Previous version, where available.

Allow authorized users to choose the correct value or resolve the conflict through a supported merge process.

Show attachment synchronization separately where appropriate.

Include detailed error messages and operation history.

14. USERS AND PERMISSIONS SCREEN

User management

Display:

- Name.
- Email.
- Organization.
- Assigned role.
- Account status.
- Last login.

Actions:

- Add User.
- Invite User.
- Edit User.
- Assign Role.
- Activate / Deactivate.
- Reset Access, where supported.

Roles and permissions

Provide roles such as:

- Administrator.
- Form Manager.
- Editor.
- Viewer.

Allow authorized administrators to create custom roles and configure permissions.

Permissions should cover:

- Viewing companies.
- Creating companies.
- Editing companies.
- Archiving and restoring.
- Managing forms.
- Managing categories.
- Managing maps.
- Importing and exporting.
- Managing users.
- Managing backups.
- Viewing audit history.
- Managing organization settings.

All permissions must also be enforced by the backend.

15. BACKUP AND RESTORE SCREEN

Provide a dedicated administration interface.

Backup

Display:

- Create Backup.
- Backup date.
- Organization.
- File size.
- Included data categories.
- Backup status.
- Download action.

Restore

Provide:

- Select Backup File.
- Validate Backup.
- Preview Contents.
- Restore Destination.
- Confirmation.
- Restoration Progress.
- Completion Report.

Include ZIP integrity and attachment verification.

Require explicit confirmation before replacing existing data.

Only authorized users may access this screen.

16. AUDIT HISTORY SCREEN

Display an organized activity log.

Table columns

- Date and time.
- User.
- Action.
- Record type.
- Record identifier.
- Organization.
- Result.

Provide filters for:

- User.
- Date range.
- Action type.
- Record type.
- Company.
- Organization.

Allow authorized users to inspect relevant historical details.

Audit records must not be editable by ordinary users.

17. SETTINGS SCREEN

Organize settings into clearly labeled sections.

1. Organization Information.
2. User Preferences.
3. User and Role Management.
4. Company Categories.
5. Company Statuses.
6. Marker Colors and Icons.
7. Forms and Custom Fields.
8. Map Preferences.
9. Map Layers and Datasets.
10. Offline Map Storage.
11. Synchronization Settings.
12. Import / Export Settings.
13. Backup Settings.
14. Storage Management.
15. Appearance.
16. Language and Regional Preferences.
17. Application Information.

Show only settings the current user is authorized to change.

18. USER PROFILE AND NOTIFICATIONS

User profile

Include:

- Name.
- Email.
- Profile photograph, where supported.
- Organization memberships.
- Assigned roles.
- Password management.
- Appearance preferences.
- Language preferences.
- Logout.

Notifications

Display:

- Synchronization completed.
- Synchronization failed.
- Conflicts requiring attention.
- Import completed or failed.
- Export completed or failed.
- Backup completed.
- Storage warnings.
- Administrative notifications.

Allow users to mark notifications as read.

19. HELP AND DOCUMENTATION SCREEN

Provide:

- Application overview.
- Getting started.
- Company registration instructions.
- Map usage instructions.
- Form builder instructions.
- Import / Export instructions.
- Offline operation guide.
- Synchronization guide.
- Backup and restoration guide.
- Frequently asked questions.
- Application version and support information.

20. RESPONSIVE DESIGN AND OFFLINE INTERFACE BEHAVIOR

Ensure all screens work appropriately on:

- Desktop computers.
- Laptops.
- Tablets.
- Mobile devices.

On mobile:

- Use a collapsible navigation menu.
- Adapt tables to mobile-friendly layouts.
- Display company details in a full-screen panel or bottom sheet.
- Keep essential map controls accessible.
- Ensure forms are easy to complete.
- Prevent important buttons from being hidden.

The offline state must be clearly visible throughout the application.

Do not display misleading success messages when an operation is only saved locally and still waiting for synchronization.

21. FINAL INTERFACE QUALITY REQUIREMENTS

Before final delivery, please verify:

1. Every navigation item opens the correct screen.
2. Every button performs its intended action.
3. Forms save and validate correctly.
4. Tables support search, filtering and sorting where appropriate.
5. Loading, empty, error and success states are provided.
6. User permissions control access to screens and actions.
7. Offline and online states are clearly distinguished.
8. All screens preserve a consistent visual design.
9. Existing data and functionality are preserved.
10. The interfaces work on desktop and mobile.

Please provide screenshots or a demonstration of every major screen.



1. Verify PWA offline functionality

The Service Worker and application-shell caching are important improvements.

Please verify that the following work without an internet connection:

- Application startup after the initial online installation and caching.
- Navigation between application sections.
- Company list and company details.
- Company registration and editing.
- Dynamic form loading and data entry.
- Search and filtering.
- Photograph and document access.
- Offline attachment creation and storage.
- Persistence after closing and restarting the browser.
- Synchronization when connectivity returns.

Please distinguish between application assets cached by the Service Worker and company data stored in IndexedDB.

Also implement:

- Service Worker update handling.
- Cache versioning and removal of obsolete caches.
- Clear offline and synchronization status.
- Storage quota and storage error handling.
- A clear message when a function requires internet access.

**Required demonstration:** Open the application online, disconnect the internet, close the browser, reopen GeoCorp GIS, and demonstrate company registration, editing, searching and access to previously stored attachments.

2. Verify complete ZIP backup and restoration

The ZIP backup structure is a good start.

Please verify that backup and restoration cover all relevant organizational information:

- Organization details.
- Company records.
- Dynamic forms.
- Published form versions.
- Custom field values.
- Company categories and statuses.
- Users and roles, subject to appropriate security rules.
- Permissions.
- Organization settings.
- Attachments and binary files.
- Attachment metadata.
- Audit history.
- Relevant map dataset metadata.

Please ensure that restoration actually restores every supported data type, rather than simply including the files in the ZIP archive.

Backup safety requirements

Implement:

- ZIP integrity validation.
- Manifest validation.
- File checksums.
- Missing attachment detection.
- Duplicate ID detection.
- Backup format versioning.
- Clear restoration error reporting.
- Protection against malicious archive paths and unsafe file extraction.
- Organization ownership and permission checks.
- Safe restoration that does not leave partially restored data if an operation fails.

Provide a preview of the backup contents before restoration.

Please also explain whether restoration replaces an organization, restores into a new organization, or supports both options. Avoid overwriting existing organizational data without explicit confirmation.

**Required demonstration:** Create a backup, restore it into a test environment, and verify company records, forms, photographs, documents, categories, settings and historical information.

3. Priority 2 – Offline map system

This remains one of the most important outstanding requirements.

Implement the offline map manager and support:

- MBTiles.
- PMTiles.
- GeoPackage.
- GeoTIFF.
- GeoJSON.

Users with appropriate permissions must be able to:

- Import map datasets.
- Add and remove layers.
- Enable and disable layers.
- View dataset names and formats.
- View geographical coverage.
- View zoom levels.
- View storage usage.
- Monitor import progress.
- Replace or update datasets.
- Identify available offline coverage.

Downloaded or imported map data must remain accessible without internet access.

Company markers, search, selection and registration must continue working offline.

Please begin with MBTiles and PMTiles, then implement the remaining formats.

Do not depend exclusively on online map tile servers. Respect map-data licensing conditions.

**Required demonstration:** Load an actual MBTiles or PMTiles dataset, disconnect the internet, restart the application, and demonstrate that the map remains visible and usable.

4. Priority 2 – Tauri desktop application

Please proceed with desktop packaging.

Provide installers for:

- Windows.
- macOS.
- Linux.

The desktop application must have:

- Local SQLite database.
- Local attachment storage.
- Offline company management.
- Offline dynamic forms.
- Offline maps.
- Synchronization.
- Backup and restoration.

The packaged application must launch and work without a development server or internet connection.

Please test the actual installed application.

5. Priority 2 – Complete synchronization

Please verify the entire synchronization process between at least two separate devices or application instances.

Required functionality:

- Automatic synchronization when internet connectivity returns.
- Synchronization at application startup.
- Configurable synchronization intervals.
- Manual Sync Now.
- Pending operation counts.
- Synchronization progress.
- Last successful synchronization.
- Failed operation reporting.
- Retry mechanism.
- Conflict detection and resolution.

Photographs and documents must synchronize reliably alongside company information.

Prevent duplicate operations, lost updates and accidental overwriting.

A record must not be considered fully synchronized while its required attachments remain pending.

6. Priority 3 – PostgreSQL + PostGIS

The current SQLite central database is acceptable for development, but the intended production architecture remains:

- Central database: PostgreSQL + PostGIS.
- Desktop local database: SQLite.
- Web offline database: IndexedDB.
- Backend: FastAPI.

Please implement:

- PostgreSQL schema.
- PostGIS configuration.
- Database migrations.
- Geographic indexes.
- Organization-level data isolation.
- Migration of existing development data.

Preserve existing companies, users, forms, attachments and audit history.

Please test geographical searches after migration.

7. Remaining form builder and map requirements

Please confirm whether the following have been fully completed and tested:

- Drag-and-drop field ordering.
- Section ordering.
- Moving fields between sections.
- Conditional visibility and validation.
- Formula calculations.
- Relationship fields.
- Repeating sections.
- Saved map filter presets.
- Map rotation and north arrow.
- Multiple map layers.
- Configurable marker sizes and status styles.

Any outstanding items should be completed before final acceptance.

8. Expanded testing

Please expand the existing five backend integration tests.

Test the complete process:

1. Create an organization.
2. Create users and roles.
3. Create categories and marker styles.
4. Build and publish a dynamic form.
5. Register companies.
6. Add photographs and documents.
7. Display companies on the map.
8. Import and export supported formats.
9. Load an offline map dataset.
10. Disconnect the internet.
11. Restart the application.
12. Create and edit companies offline.
13. Verify offline maps and attachments.
14. Reconnect to the internet.
15. Synchronize the data.
16. Resolve a synchronization conflict.
17. Create a complete ZIP backup.
18. Restore the ZIP backup.
19. Verify that all records and attachments are intact.

Please provide automated test results and a demonstration of this workflow.

1. Verify all dynamic field types

The new field types must be implemented throughout the complete application.

For every field type, verify:

1. It can be added to a form.
2. Its properties can be configured.
3. Its label can be changed.
4. It can be moved and reordered.
5. It can be marked required or optional.
6. Its validation works.
7. Its value can be entered when registering a company.
8. Its value is saved correctly.
9. Its value can be edited later.
10. Its value appears correctly in the company information panel.
11. Its value survives application restart.
12. Its value survives offline-to-online synchronization.

Please specifically verify:

- Decimal: decimal precision and minimum/maximum values.
- Time: correct time storage and display.
- Date/time: correct timezone handling.
- Multiselect: saving and displaying multiple selected values.
- Address: structured address information.
- Coordinates: latitude/longitude validation and map selection.
- Formula: automatic calculation and recalculation when source values change.
- Relationship: linking one record to another without creating broken references.
- Repeating section: adding, editing, deleting and displaying multiple entries.

2. Complete the form builder

Please confirm that the following are working:

- Drag-and-drop field ordering.
- Section ordering.
- Moving fields between sections.
- Conditional field visibility.
- Conditional required fields.
- Repeating sections.
- Formula calculations.
- Form preview.
- Draft saving.
- Immutable published form versions.
- Non-destructive field archival.

If any of these are not yet implemented, please complete them.

3. Verify import functionality

The import parser is a good step. Please complete the full import workflow.

Required formats:

- CSV.
- XLSX.
- JSON.
- GeoJSON.
- KML.
- KMZ.

The import process must include:

- Column mapping.
- Field mapping.
- Preview.
- Validation.
- Duplicate detection.
- Coordinate validation.
- Error reporting.
- Confirmation before importing.
- Import summary.

Test files containing both valid and invalid records.

Importing must not silently skip records or overwrite existing company information.

4. Complete saved map filters

Please verify that users can:

- Filter by category.
- Filter by company status.
- Filter by country, region and city.
- Filter by custom form fields.
- Combine multiple filters.
- Save named filter presets.
- Load, edit and delete presets.

Please preserve these settings between sessions.

PART B – Priority 2: Offline-First Application

This is now the main development priority.

The central requirement is that GeoCorp GIS must remain genuinely useful without an internet connection.

5. PWA Service Worker and offline application

Implement a complete PWA.

Requirements:

- Service Worker registration.
- Application asset caching.
- Offline application startup after initial successful installation and caching.
- Offline navigation between application sections.
- IndexedDB persistence.
- Offline company registration and editing.
- Offline dynamic form access.
- Offline search and filtering.
- Offline attachment handling.
- Automatic synchronization when internet connectivity returns.
- Clear online/offline status.

The application must not show a blank screen or fail to start simply because the internet is unavailable.

Provide a clear indication when a feature requires internet access, such as an online geocoding service.

Please test by:

1. Opening the application online.
2. Allowing its required assets to be cached.
3. Disconnecting the internet.
4. Closing and restarting the browser.
5. Opening GeoCorp GIS again.
6. Registering and editing companies.
7. Confirming that the data remains saved.

6. Offline map system

Please implement a proper offline map manager.

Supported formats

- MBTiles.
- PMTiles.
- GeoPackage.
- GeoTIFF.
- GeoJSON.

Support the appropriate vector, raster and geographical data types.

Where a format requires conversion or a local tile-serving mechanism, implement and document that process.

Map manager functionality

Authorized users must be able to:

- Import map datasets.
- Add and remove map layers.
- Enable and disable layers.
- View dataset names and formats.
- View geographical coverage.
- View zoom levels.
- View storage usage.
- Monitor import progress.
- Replace or update datasets.
- Identify areas available offline.
- Manage downloaded map packages.

Actual offline functionality

After downloading or importing a map dataset, disconnect the internet.

The application must still:

- Display the downloaded map.
- Allow zooming and panning.
- Display company markers.
- Allow company selection.
- Allow company search.
- Allow company registration and editing.

Clearly indicate when a user moves outside the downloaded map coverage.

Do not depend exclusively on online map tile servers.

Please demonstrate offline operation using actual map files, not only sample GeoJSON layers.

7. Tauri desktop application

Package GeoCorp GIS using Tauri.

Required installers:

- Windows.
- macOS.
- Linux.

The packaged desktop application must include:

- Local SQLite database.
- Local attachment storage.
- Offline company records.
- Offline forms.
- Offline maps.
- Synchronization.
- Backup and restoration.

Please verify that the packaged application starts and works without internet access.

The desktop version must not depend on the development server or an active browser session.

8. Complete synchronization

Please verify that synchronization works between multiple devices and users.

Required functionality:

- Automatic synchronization on connectivity return.
- Synchronization at application startup.
- Configurable synchronization interval.
- Manual Sync Now.
- Pending operation count.
- Progress indicator.
- Last successful synchronization.
- Failed operation reporting.
- Retry mechanism.
- Conflict detection and resolution.

Synchronize photographs and documents as well as company information.

Do not mark a company record as fully synchronized if its required attachments have not been uploaded.

Prevent duplicate operations, lost changes and accidental overwriting.

Please demonstrate synchronization between two separate application instances.

PART C – Priority 3: Production Readiness

9. PostgreSQL + PostGIS

Implement the intended production database architecture:

- Central: PostgreSQL + PostGIS.
- Desktop: SQLite.
- Web: IndexedDB.
- Backend: FastAPI.

Provide:

- Database schema.
- PostGIS configuration.
- Migrations.
- Geographical indexes.
- Organization-level data isolation.
- Migration of existing development data.

Preserve all existing company records, users, forms, attachments and audit history.

10. Complete backups and restoration

Implement ZIP backups containing:

- Organization information.
- Companies.
- Forms and form versions.
- Custom field values.
- Categories and settings.
- Users and roles where appropriate.
- Photographs.
- Documents.
- Attachment metadata.
- Relevant audit history.
- Map dataset metadata where applicable.

Include a manifest and integrity verification.

Test restoration and confirm that all records and attachments are recovered.

11. Settings and administration

Complete the remaining administration screens:

- Categories and statuses.
- Marker colors and icons.
- Forms and fields.
- Map layers and offline datasets.
- Synchronization settings.
- Storage management.
- Backup and restoration.
- User roles and permissions.
- Organization settings.

PART D – Final Testing and Delivery

12. Required end-to-end test

Please perform and document this complete scenario:

1. Install GeoCorp GIS.
2. Open it online.
3. Create an organization.
4. Create users and assign roles.
5. Create categories and marker styles.
6. Build and publish a custom form.
7. Register several companies.
8. Add photographs and documents.
9. Select company locations using the map picker.
10. Display companies on the map.
11. Search and filter companies.
12. Import companies from XLSX and KML.
13. Export companies to XLSX, KML and KMZ.
14. Download or import an offline map dataset.
15. Disconnect the internet.
16. Restart the application.
17. Verify that offline maps remain visible.
18. Create and edit companies offline.
19. Upload or attach documents offline.
20. Reconnect to the internet.
21. Synchronize changes.
22. Resolve a synchronization conflict.
23. Open another device and verify the synchronized information.
24. Create a complete backup.
25. Restore the backup.
26. Verify all companies, forms, photographs and documents.

Please provide test results and screenshots or a demonstration of the complete workflow.


1.1 Dynamic Form Builder – remaining field types

The following field types and capabilities still need to be implemented or demonstrated:

- Decimal numbers.
- Time.
- Date and time.
- Multiple-choice dropdown.
- Address.
- Geographic coordinates.
- Image upload field.
- File attachment field.
- Formula/calculated field.
- Relationship field.
- Repeating sections.

1.2 Advanced form management

Complete the following:

- Drag-and-drop field ordering.
- Drag-and-drop section ordering.
- Move fields between sections.
- Rename and edit fields.
- Configure default values and validation rules.
- Configure conditional visibility and required fields.
- Configure repeating sections.
- Configure calculated fields using a safe formula engine.
- Preview forms before publication.
- Preserve immutable published form versions.
- Preserve historical company values when fields are archived or forms change.

Please ensure that adding or changing a field automatically updates the company registration form and company information panel.

1.3 Map filters and saved presets

Implement:

- Filters by company category and status.
- Filters by country, region and city.
- Filters using custom form fields.
- Multiple filters operating simultaneously.
- Save filter combinations under custom names.
- Load, edit and delete saved filters.
- Keep saved filters associated with the correct user or organization.

1.4 Import functionality

The latest report confirms XLSX, KML and KMZ export, but not import.

Please implement and test imports for:

- CSV.
- XLSX.
- JSON.
- GeoJSON.
- KML.
- KMZ.

Create an import wizard with:

1. File selection.
2. File analysis.
3. Column-to-field mapping.
4. Data preview.
5. Required-field validation.
6. Coordinate validation.
7. Duplicate detection.
8. Error reporting.
9. Import confirmation.
10. Final import report.

Do not assume export support means import support is complete.

2. Priority 2 – Offline Map System

This is a critical requirement of GeoCorp GIS.

2.1 Supported offline formats

Implement and test:

- MBTiles.
- PMTiles.
- GeoPackage.
- GeoTIFF.
- GeoJSON.

Support appropriate vector and raster map layers, including a documented approach for formats that require conversion or a local tile-serving mechanism.

2.2 Offline Map Manager

Create a dedicated interface where authorized users can:

- Import map datasets.
- Download supported map packages where licensing permits.
- Add, remove, enable and disable map layers.
- View map dataset names and formats.
- View geographical coverage.
- View zoom-level coverage.
- View file sizes and storage usage.
- View import and download progress.
- Replace or update datasets.
- Identify which geographical areas are available offline.

2.3 Offline map testing

The following must work without an internet connection:

- Previously downloaded map layers remain visible.
- Map zooming and panning work within downloaded coverage.
- Company markers remain visible.
- Company search and selection continue working.
- Company registration and editing continue working.
- The application clearly identifies areas outside available map coverage.

Do not rely exclusively on online tile servers.

Please demonstrate actual offline map operation, not just successful dataset import.

3. Priority 2 – Complete Web PWA

Implement the missing PWA functionality.

Requirements:

- Service Worker.
- Application asset caching.
- Offline application startup after initial installation and successful caching.
- IndexedDB persistence.
- Offline company registration and editing.
- Offline form access.
- Offline attachment handling within available storage limits.
- Automatic synchronization when connectivity returns.
- Clear indication of available storage and storage errors.

Test the application after disconnecting the internet and restarting the browser.

4. Priority 2 – Desktop Application

Package GeoCorp GIS using Tauri.

Provide working installers for:

- Windows.
- macOS.
- Linux.

The desktop application must include:

- Local SQLite database.
- Local attachment storage.
- Offline company management.
- Offline dynamic forms.
- Offline maps.
- Synchronization with the central server.
- Backup and restoration.

The desktop application must launch and remain usable without internet access.

Please test the actual packaged application, not only the development environment.

5. Priority 2 – Complete Synchronization

Please verify and complete:

- Automatic synchronization when connectivity returns.
- Synchronization at application startup.
- Configurable synchronization intervals.
- Manual Sync Now.
- Pending operation counts.
- Synchronization progress.
- Last successful synchronization.
- Failed operation reporting.
- Retry functionality.
- Conflict comparison and resolution.

Photographs and documents must synchronize reliably, not just company text and coordinates.

A record must not be considered fully synchronized while its required attachments are still pending.

Prevent duplicate operations, lost changes, and accidental overwriting.

Please test synchronization between at least two devices or application instances.

6. Priority 3 – PostgreSQL and PostGIS

The current SQLite central database is acceptable for development, but the intended production architecture is:

- Central database: PostgreSQL + PostGIS.
- Desktop local database: SQLite.
- Web local database: IndexedDB.
- Backend: FastAPI.

Please implement:

- PostgreSQL database schema.
- PostGIS configuration.
- Database migrations.
- Geographic indexes.
- Organization-level data isolation.
- Migration of existing development data where applicable.

Do not lose any existing companies, users, forms, attachments, or audit history.

Please verify that geographical searches and company-location queries work correctly after migration.

7. Priority 3 – Complete Backup and Restoration

The current JSON organization backup is not sufficient as the final backup solution.

Implement complete ZIP backups containing:

- Organization information.
- Company records.
- Dynamic forms and published versions.
- Custom field values.
- Users, roles and permissions where appropriate.
- Categories and settings.
- Map dataset metadata.
- Photographs.
- Documents.
- Attachment metadata.
- Relevant audit and historical records.

Include a backup manifest and integrity verification.

Implement restoration and demonstrate that the restored organization contains all records, photographs, documents, forms and settings.

8. Priority 3 – Settings and Administration

Please complete the administration screens for:

- Company categories.
- Company statuses.
- Marker colors and icons.
- Custom forms and fields.
- Map layers and offline datasets.
- Synchronization interval.
- Storage management.
- Backup and restoration.
- User roles and permissions.
- Organization settings.

Changes to categories and marker styles must update the map correctly without modifying company data.

9. Map improvements still to verify

Please confirm whether the following have been completed:

- Map rotation.
- North arrow.
- Reset map orientation.
- Reset map position.
- Configurable marker sizes.
- Different marker styles by company status.
- Saved filter presets.
- Multiple map layers.
- Selection of multiple companies.
- Handling of multiple companies at identical coordinates.

Do not mark these complete without demonstrating them.

10. Expand testing and quality assurance

The existing five passing tests are a useful foundation, but please expand testing to cover the complete application.

At minimum, test this scenario:

1. Create an organization.
2. Create users with different roles.
3. Create company categories and marker styles.
4. Build a custom form with different field types.
5. Reorder fields and sections.
6. Configure conditional fields.
7. Add a repeating section.
8. Publish the form.
9. Register a company.
10. Select its location using the map picker.
11. Upload photographs and documents.
12. Display the company on the map.
13. Search and filter companies.
14. Export company records.
15. Import records from supported formats.
16. Disconnect the internet.
17. Restart the application offline.
18. Register and edit companies offline.
19. Verify offline maps.
20. Reconnect and synchronize.
21. Resolve an actual synchronization conflict.
22. Back up the organization.
23. Restore the backup.
24. Verify that photographs and documents are restored.
25. Test permissions using different user accounts.






1.1 Additional field types

Add the following missing field types:

1. Decimal / floating-point number.
2. Time.
3. Date and time.
4. Multiple-choice dropdown.
5. Address.
6. Geographic coordinates.
7. Image upload.
8. File attachment.
9. Formula / calculated field.
10. Relationship field.
11. Repeating section.

1.2 Drag-and-drop form management

Users with the appropriate permissions must be able to:

- Drag fields into a different position.
- Reorder fields.
- Reorder sections.
- Move fields between sections.
- Rename fields.
- Edit field descriptions and labels.
- Change field settings.
- Duplicate fields where appropriate.
- Archive fields without destroying historical information.

The displayed field label must be separate from its permanent internal UUID.

1.3 Advanced form functionality

Implement:

- Required and optional fields.
- Default values.
- Minimum and maximum values.
- Dropdown option management.
- Conditional field visibility.
- Conditional required fields.
- Repeating sections for contacts, branches, employees, facilities, and other records.
- Formula-based calculated fields.
- Form preview before publication.
- Draft saving.
- Immutable published form versions.

Formula fields must use a restricted and safe calculation engine, not arbitrary JavaScript or Python execution.

Existing company records must retain their original form version. Changes to a form must not silently destroy or misinterpret previously saved values.

1.4 Acceptance test

Create a new form, add different field types, reorder them, configure conditions, publish the form, register a company using it, and verify that all values are saved and displayed correctly.

PHASE 2 – Complete Company Registration

The existing company registration functionality is working. Please add the missing map coordinate-picker functionality.

2.1 Map coordinate picker

When registering or editing a company, the user must be able to:

- Open a map inside the registration form.
- Click the desired location.
- Automatically populate latitude and longitude.
- Move the marker to adjust the position.
- Search for a location where online geocoding is available.
- Enter coordinates manually.
- See the selected location on the map before saving.

The coordinate picker must also work with available offline map data. Manual coordinate entry must always remain possible.

2.2 Data validation

Validate latitude and longitude using WGS84 coordinates:

- Latitude: -90 to +90.
- Longitude: -180 to +180.

Do not allow invalid coordinates to create map markers.

PHASE 3 – Complete Map Functionality

Keep the existing map working while adding the following capabilities.

3.1 Marker clustering

Implement marker clustering for locations containing many companies.

Requirements:

- Group nearby markers automatically.
- Display the number of companies in each cluster.
- Expand clusters when zooming in.
- Support spiderfying or an alternative selector when multiple companies share the same coordinates.
- Allow the user to select an individual company from an overlapping-marker list.
- Selecting a company must open its correct information panel.

Clustering must not combine or lose company records.

3.2 Marker customization

Allow authorized users to configure:

- Marker colors by company category.
- Marker icons.
- Marker sizes.
- Marker appearance by company status.
- Company name labels.
- Label visibility.
- Marker visibility.

Category and marker-style settings must be saved and restored.

3.3 Map orientation and navigation

Add:

- Map rotation where supported.
- North arrow.
- Reset orientation.
- Reset map position.
- Zoom controls.
- Fullscreen.
- Scale indicator.
- Current cursor coordinates.

Please evaluate whether the existing Leaflet implementation can support rotation using a suitable maintained plugin. Do not migrate to another map engine unless there is a clear technical reason and the migration will not compromise existing functionality.

3.4 Advanced filtering

Add:

- Filters by category.
- Filters by company status.
- Filters by city, region, and country.
- Filters using custom form fields.
- Multiple simultaneous filters.
- Save filter combinations as named presets.
- Load, edit, and delete saved presets.

Saved filters should be associated with the appropriate user or organization.

PHASE 4 – Offline Map Data Management

This is a major requirement, not an optional enhancement.

The system must support both online maps and locally stored offline maps.

4.1 Supported formats

Implement support for:

- MBTiles.
- GeoPackage.
- PMTiles.
- GeoJSON.
- GeoTIFF.

Where a format cannot be rendered directly by the chosen map engine, provide a reliable conversion or serving mechanism and document its limitations.

4.2 Offline map manager

Create a dedicated Map Data / Offline Maps management section.

Authorized users must be able to:

- Import map datasets.
- Add map layers.
- Remove or archive layers.
- Enable and disable layers.
- View dataset names and formats.
- View geographical coverage.
- View available zoom levels.
- View storage size.
- View download or import progress.
- See which areas are available offline.
- Manage downloaded map packages.
- Update or replace datasets.

4.3 Offline map operation

When internet access is unavailable:

- Previously downloaded maps must remain visible.
- Users must be able to zoom and pan within available map coverage.
- Company markers must remain visible.
- Company search and selection must continue working.
- Company registration and editing must remain possible.
- The application must clearly indicate when a location is outside downloaded map coverage.

Do not rely exclusively on online map tile servers.

Please also respect the licensing and redistribution conditions of every map-data source. Do not assume that public online map tiles may be downloaded and redistributed without permission.

PHASE 5 – Complete Desktop and Web Applications

5.1 Desktop application

Package the application using Tauri.

Provide working installers for:

- Windows.
- macOS.
- Linux.

The desktop application must have:

- A local SQLite database.
- Local attachment storage.
- Offline company management.
- Offline forms.
- Offline maps.
- Synchronization with the central server.
- Backup and restore functionality.

The application must start and remain usable without an internet connection.

5.2 Web application

Complete the PWA functionality.

Implement:

- Service Worker.
- Application asset caching.
- Offline application startup after the initial successful installation/load.
- IndexedDB persistence.
- Offline company creation and editing.
- Offline form access.
- Offline attachment handling within available browser storage limits.
- Synchronization when connectivity returns.

Show a clear message when browser storage is unavailable or approaching its limits.

The desktop and web applications should provide consistent core functionality, with any platform-specific limitations clearly documented.

PHASE 6 – Complete Offline Synchronization

The existing synchronization system is working, but it must be verified against real-world situations.

6.1 Automatic synchronization

Implement automatic synchronization:

- When internet connectivity returns.
- When the application starts and connectivity is available.
- At a configurable interval.
- When the user manually selects Sync Now.

6.2 Synchronization status

Display:

- Online or offline status.
- Number of pending operations.
- Synchronization progress.
- Last successful synchronization.
- Failed operations.
- Conflict count.
- Error details.
- Retry option.

6.3 Conflict handling

Do not use simple last-write-wins behavior.

If two users edit different fields, merge their changes where safe.

If two users edit the same field, identify the conflict and allow an authorized user to compare:

- Local version.
- Server version.
- Previous version, where available.

Allow the user to select the correct value or resolve the conflict through an appropriate merge process.

6.4 Data safety

Every local change must be saved reliably before it enters the synchronization queue.

Prevent duplicate operations, lost updates, and accidental deletion.

Synchronization must also include photographs, documents, and attachment metadata. A company record must not be marked fully synchronized while its required attachments remain unsynchronized.

PHASE 7 – Complete Import and Export

The existing CSV, JSON, and GeoJSON support must remain functional.

Add:

- Excel XLSX import and export.
- KML import and export.
- KMZ import and export.

7.1 Import wizard

Create a proper import process:

1. Select the file.
2. Analyze its contents.
3. Identify columns and data types.
4. Map source columns to company fields.
5. Preview the resulting records.
6. Validate required fields and coordinates.
7. Detect potential duplicates.
8. Allow the user to review errors.
9. Confirm import.
10. Display the final import report.

7.2 Duplicate detection

Detect possible duplicates using configurable matching criteria, such as:

- Company name.
- Registration number.
- Email.
- Telephone.
- Other selected fields.

Allow the user to skip, update, or import a suspected duplicate as a separate record, subject to permissions.

7.3 Export

Allow users to export:

- All companies.
- Selected companies.
- Filtered companies.
- Company information and custom fields.
- Coordinates and geographical information.
- Supported photographs and documents where applicable.

Preserve relationships and field information as far as the selected export format permits.

PHASE 8 – Complete Settings and Administration

Expand the existing Settings section.

It must provide appropriate administration screens for:

1. Organization details.
2. User management.
3. Roles and permissions.
4. Company categories.
5. Company statuses.
6. Dynamic forms.
7. Form fields and sections.
8. Marker colors and icons.
9. Map layers and datasets.
10. Offline map storage.
11. Import and export.
12. Synchronization settings.
13. Backup and restoration.
14. Audit history.
15. Application preferences.

8.1 Categories and marker styles

Authorized administrators must be able to create, rename, edit, reorder, archive, and configure company categories.

Each category should support a configurable marker color and icon.

Changing a category's visual style must update the map without changing the underlying company records.

8.2 Synchronization settings

Allow authorized administrators to configure the automatic synchronization interval and other appropriate synchronization preferences.

PHASE 9 – Production Database and Backup Architecture

The current SQLite central database is acceptable for development, but it must not be the final production architecture for a multi-user system.

Implement the intended architecture:

- Central production database: PostgreSQL + PostGIS.
- Desktop local database: SQLite.
- Web offline database: IndexedDB.
- Backend API: FastAPI.
- Map display: retain the existing map engine unless a documented technical requirement justifies changing it.

9.1 Database migration

Provide:

- PostgreSQL schema.
- PostGIS configuration.
- Database migrations.
- Indexes for geographical searches.
- Organization-level data isolation.
- Migration from the existing SQLite development data where applicable.

Do not lose existing company records, forms, users, attachments, or audit history during migration.

9.2 Complete backups

The backup system must include:

- Organizations.
- Users and roles where appropriate.
- Company records.
- Dynamic forms and versions.
- Custom field values.
- Categories and settings.
- Map dataset metadata.
- Photographs.
- Documents.
- Attachment metadata.
- Relevant audit and historical information.

Provide a ZIP backup containing the required database export and binary attachments, with a manifest and integrity checks.

9.3 Restoration

Implement restoration and verify that a restored organization contains its company records, photographs, documents, forms, and settings.

Backups must not be considered complete if they contain only JSON records while omitting binary attachments.

PHASE 10 – Testing and Quality Assurance

Please expand the current five integration tests into a more comprehensive automated test suite.

At minimum, test the following workflow:

1. Create an organization.
2. Create users and assign roles.
3. Create company categories.
4. Configure category marker colors and icons.
5. Create a custom form.
6. Add different field types.
7. Reorder fields.
8. Configure conditional fields.
9. Add a repeating section.
10. Publish the form.
11. Register a company.
12. Select its geographical position on the map.
13. Upload photographs and documents.
14. Find the company on the map.
15. Open its full information panel.
16. Edit the company.
17. Export company data.
18. Disconnect the internet.
19. Register and edit companies offline.
20. Restart the application while offline and verify that data remains available.
21. Restore internet connectivity.
22. Synchronize offline changes.
23. Create and resolve a genuine synchronization conflict.
24. Import a file containing valid and invalid records.
25. Create a complete backup.
26. Restore the backup and verify all records and attachments.

Also test:

- Multiple users editing records.
- Multiple organizations.
- Permission restrictions.
- Large company datasets.
- Overlapping markers.
- Offline map coverage.
- Application restart.
- Interrupted synchronization.
- Failed attachment uploads.
- Database migration.

Please provide the test results and explain any failures.

PHASE 11 – Final Deliverables

At completion, provide:

1. Complete desktop application source code.
2. Complete web application source code.
3. Backend source code.
4. PostgreSQL and PostGIS schema.
5. Database migration files.
6. API documentation.
7. Windows installer.
8. macOS installer.
9. Linux installer.
10. Web deployment package.
11. Offline map import and management documentation.
12. Backup and restoration documentation.
13. Installation and configuration instructions.
14. User manual.
15. Administrator manual.
16. Automated test suite and results.

All source code must be organized and version-controlled.

IMPLEMENTATION ORDER AND REPORTING

Please implement the remaining work in the following order:

**Priority 1 – Core functionality**

- Complete dynamic form builder.
- Map coordinate picker.
- Marker clustering and overlapping-marker selection.
- XLSX, KML, and KMZ import/export.
- Saved map filters.

**Priority 2 – Offline and deployment**

- Offline map formats and map manager.
- PWA Service Worker and offline startup.
- Tauri desktop application and installers.
- Complete automatic synchronization and attachment synchronization.

**Priority 3 – Production readiness**

- PostgreSQL + PostGIS migration.
- Complete ZIP backups and restoration.
- Settings and administration improvements.
- Comprehensive automated testing and documentation.

Please review dependencies before starting implementation. In particular, make sure that the database and attachment architecture will support the final desktop, web, and offline synchronization requirements.

For each phase, please provide:

- Features completed.
- Features still outstanding.
- Screenshots or a live demonstration.
- Automated test results.
- Any technical limitations.
- Estimated time for the next phase.





1. COMPLETE DYNAMIC FORM BUILDER

The current form builder is a good foundation, but it must support the following additional field types:

- Short text.
- Long text.
- Integer.
- Decimal number.
- Currency.
- Date.
- Time.
- Date and time.
- Yes/No.
- Single-choice dropdown.
- Multiple-choice dropdown.
- Email.
- Telephone.
- Website URL.
- Rating.
- Address.
- Geographical coordinates.
- Image upload.
- File attachment.
- Formula/calculated field.
- Relationship field.
- Repeating section.

Additional functionality

Authorized users must be able to:

1. Add new fields and assign their names.
2. Rename fields and change labels.
3. Change field types where safe.
4. Configure field properties.
5. Make fields mandatory or optional.
6. Configure validation rules.
7. Create and edit dropdown options.
8. Reorder fields using drag and drop.
9. Create, rename, and reorder sections.
10. Move fields between sections.
11. Configure conditional visibility.
12. Create repeating sections.
13. Create calculated fields.
14. Preview forms before publishing.
15. Save drafts.
16. Publish new immutable form versions.
17. Archive or remove any field type.

**Important:** When a field is archived, historical company information must remain preserved. Permanent deletion must require separate authorization and dependency checks.

Newly created fields must automatically appear in both the company registration form and the company information panel on the map.

2. COMPANY REGISTRATION AND INFORMATION

Please confirm that company registration includes all the following fields:

General information

- Company name.
- Company category.
- Registration number.
- Company status.
- Company description.
- Establishment date.

Contact information

- Telephone.
- Email.
- Website.
- Contact person.
- Additional contact information.

Address and geographical location

- Country.
- Region.
- City.
- Street.
- Building number.
- Postal code.
- Latitude.
- Longitude.
- Location selection directly on the map.

Images and documents

- Company logo.
- Main photograph.
- Multiple additional photographs.
- Document attachments.
- Internal notes.

All fields must be configurable, and users must be able to add further fields through the form builder.

3. COMPANY INFORMATION PANEL

Please verify and complete the following functionality:

- Display the company logo and main photograph.
- Display all company information.
- Display custom fields in their configured section order.
- Display photographs in a gallery.
- Open photographs in a larger image viewer.
- Navigate between photographs.
- Upload, replace, reorder, and remove photographs.
- Upload, view, and download documents.
- Edit company information.
- Copy geographical coordinates.
- Center the map on the selected company.
- Open the company website.
- Call the company where supported.
- Send email where supported.
- Open directions to the company.
- View company change history.
- Archive and restore companies.
- Delete companies subject to permissions.

The panel must display all populated custom fields automatically, without requiring additional programming whenever a new field is created.

4. MAP FUNCTIONALITY

The current map already includes several important features. Please confirm the following additional requirements:

Map navigation

- Mouse-wheel zoom.
- Click-and-drag panning.
- Zoom buttons.
- Full-screen mode.
- Map rotation.
- North arrow.
- Scale indicator.
- Coordinate display.
- Reset map orientation.
- Reset map position.

Company markers

- Custom marker icons.
- Custom marker colors.
- Configurable marker sizes.
- Company name labels.
- Different marker styles for different categories.
- Different visual indicators for company status.
- Highlighting of selected companies.
- Marker clustering.

Additional map interactions

- Handle multiple companies at the same coordinates.
- Allow users to select individual companies from overlapping markers.
- Allow selection of multiple companies.
- Allow geographical area selection where practical.
- Synchronize map selection with the company list.
- Support configurable map layers.

Company search and filters

Please extend the search and filtering functionality to support:

- Company name.
- Category.
- Country.
- Region.
- City.
- Status.
- Registration number.
- Custom form fields.

Users should be able to apply multiple filters simultaneously and clear them easily.

Where supported, users should also be able to save frequently used filters.

5. MAP DATA AND OFFLINE MAPS

The application must support both online and offline geographical data.

Please confirm support for:

- Worldwide geographical coverage.
- Individual countries.
- Regions and cities.
- Custom geographical areas.
- Online map services.
- Imported offline map data.
- Downloaded offline map data.

Required formats to support where appropriate:

- MBTiles.
- GeoPackage.
- PMTiles.
- GeoJSON.
- GeoTIFF.

Users with appropriate permissions must be able to:

- Import map datasets.
- Download available map datasets.
- Enable and disable layers.
- Rename layers.
- Remove layers.
- View geographical coverage.
- View available zoom levels.
- Manage storage usage.

The application must clearly show which geographical areas are available offline.

**Important:** Offline company records alone are not sufficient. Users must also be able to display locally available geographical map data without an internet connection.

6. DESKTOP AND WEB APPLICATIONS

Please confirm that both versions are included in the final delivery.

Desktop

- Installable desktop application.
- Local database.
- Offline company management.
- Offline maps.
- Local photographs and attachments.
- Synchronization with the central server.

Web

- Browser-based application.
- Responsive interface.
- Offline support through appropriate browser storage and service-worker functionality.
- Local company data.
- Synchronization with the central server.

Both versions must provide consistent core functionality.

If desktop packaging or a fully functional offline web implementation is still outstanding, please include it in the remaining development plan.

7. REAL OFFLINE FUNCTIONALITY AND SYNCHRONIZATION

Please verify that the Online / Offline Mode toggle reflects actual connectivity and does not merely simulate offline operation.

The application must support:

Offline

- Open previously synchronized records.
- Search companies locally.
- Add companies.
- Edit companies.
- Upload photographs and documents.
- Change company coordinates.
- Use locally available forms.
- View locally available maps.
- Preserve pending changes.

Automatic synchronization

- Synchronize when connectivity returns.
- Synchronize when the application starts and a connection is available.
- Support configurable synchronization intervals.
- Upload local changes.
- Download remote changes.

Manual synchronization

- Sync Now button.
- Synchronization progress.
- Pending changes.
- Last successful synchronization.
- Error notifications.
- Conflict notifications.

Conflict resolution

The system must detect simultaneous changes by different users.

It must not simply overwrite information using last-write-wins logic.

Users must be able to compare local and server versions and resolve conflicts safely.

8. USER MANAGEMENT AND PERMISSIONS

Please confirm that the application supports:

- Multiple users.
- Organization management.
- User invitations or account creation.
- Login and logout.
- Password management.
- User roles.
- Custom roles.
- Individual permissions.
- Role-based permissions.
- Permission overrides.
- User activation and deactivation.

The organization must be able to designate specific users to manage forms, fields, maps, company records, and settings.

Permissions must be enforced by the backend, not only by the user interface.

9. IMPORT AND EXPORT

The current implementation reports CSV, JSON, and GeoJSON support.

Please add or confirm support for:

- Excel/XLSX.
- KML.
- KMZ.

Import functionality must include:

1. File upload.
2. File analysis.
3. Column mapping.
4. Field matching.
5. Data validation.
6. Preview before importing.
7. Duplicate detection.
8. Import progress.
9. Error reporting.
10. Import history.

Export functionality must allow users to export selected companies or all authorized company records.

Where possible, exported data should preserve geographical coordinates, custom fields, and relationships.

10. SETTINGS AND ADMINISTRATION

Please ensure the Settings module includes:

- Organization settings.
- User management.
- Role management.
- Permissions.
- Company categories.
- Form management.
- Field management.
- Section management.
- Marker styles.
- Map layers.
- Map datasets.
- Import/export settings.
- Synchronization settings.
- Storage management.
- Backup and restoration.
- Audit history.
- Application settings.

Authorized users must be able to manage these settings without modifying source code.

11. DATABASE, BACKUPS AND DATA PROTECTION

Please confirm the final database architecture and provide details of:

- Central database.
- Local desktop database.
- Web offline storage.
- Company records.
- Dynamic form definitions.
- Form versions.
- Attachments.
- User permissions.
- Synchronization history.
- Conflict records.
- Audit history.

The central database should use PostgreSQL with PostGIS, with appropriate local storage for desktop and web operation.

The backup system must support:

- Full organization backups.
- Company records.
- Forms and form versions.
- Historical field values.
- Photographs and documents.
- Settings.
- Relevant map configuration.
- Restoration and integrity validation.

A JSON export alone should not be considered a complete backup if associated photographs and documents are not included or otherwise safely preserved.

12. TESTING AND FINAL VERIFICATION

Before final delivery, please demonstrate the following complete workflow:

1. Create a company category.
2. Create a custom company form.
3. Add several different field types.
4. Publish the form.
5. Register a company.
6. Upload its logo and photographs.
7. Attach a document.
8. Select its geographical location.
9. Save the company.
10. Verify that its marker appears on the map.
11. Click the marker.
12. Verify that all company details appear correctly.
13. Edit the company and change its location.
14. Verify that the marker moves.
15. Work offline and create another company.
16. Restore connectivity and synchronize.
17. Test conflict resolution.
18. Export company information.
19. Back up the organization.
20. Restore the backup and verify the data.

Please also test with multiple users and a realistic number of company records.

13. REQUIRED FINAL DELIVERABLES

Please provide:

1. Complete desktop application.
2. Complete web application.
3. Complete backend source code.
4. Database schema and migrations.
5. API documentation.
6. Installation instructions.
7. Configuration instructions.
8. Backup and restoration instructions.
9. Automated test results.
10. Technical documentation.
11. User instructions.
12. Source code in a version-controlled repository.

Please also provide a list of any remaining known limitations.




1. MAIN PROJECT OBJECTIVE

Develop a professional company mapping and management application available on both desktop and web.

The application must allow users to register companies, display them on an interactive map, access their information, manage photographs and documents, customize registration forms, and work both online and offline.

2. REQUIRED FEATURES AND FUNCTIONS

A. Interactive map

- Display all registered companies at their geographical coordinates.
- Support zooming, panning, rotation, full-screen mode, and map controls.
- Display company markers with configurable icons and colors.
- Display company names next to markers when enabled.
- Support marker clustering.
- Support multiple map layers.
- Provide coordinate and scale indicators.
- Support online and downloaded/imported offline maps.

B. Company markers and interaction

- Clicking a marker must highlight the selected company.
- Display a quick information popup.
- Provide a button to open the full company information panel.
- Keep the map visible while displaying company information.
- Synchronize selection between the map and company list.
- Handle multiple companies at the same geographical location.

C. Company information panel

Display:

- Company name and logo.
- Category and status.
- Company description.
- Contact details.
- Address and coordinates.
- All configured custom fields.
- Photographs and image galleries.
- Documents and attachments.
- Additional notes.

Provide actions to edit, call, email, open the website, copy coordinates, view directions, and manage records according to permissions.

D. Company registration

Provide an organized registration form containing:

- Company name.
- Category.
- Registration number.
- Status.
- Description.
- Telephone.
- Email.
- Website.
- Contact person.
- Country.
- Region.
- City.
- Street and building number.
- Postal code.
- Latitude and longitude.
- Logo and photographs.
- Documents.
- Additional notes.

Users must be able to select company locations directly on the map or enter coordinates manually.

E. Dynamic form builder

This is a particularly important requirement.

Authorized users must be able to:

- Create new fields.
- Assign names and labels.
- Select field types.
- Edit and rename fields.
- Reorder fields.
- Create sections.
- Configure required and optional fields.
- Create dropdown options.
- Add conditional fields.
- Add repeating sections.
- Create formula fields.
- Archive or remove any field type.

Newly created fields must automatically appear in the company registration form and company information panel.

Historical values must be preserved when fields are archived.

F. Search and filtering

Allow users to search and filter companies by:

- Name.
- Category.
- Country.
- Region.
- City.
- Status.
- Registration number.
- Custom fields.

Selecting a search result must highlight the corresponding marker and open the company information panel.

G. User management and permissions

- Support multiple users.
- Support organizations and user roles.
- Allow permissions to be assigned to specific users or roles.
- Allow designated users to manage forms, fields, maps, and company records.
- Enforce permissions on the backend.

H. Offline functionality

- Allow users to access locally available company records.
- Display downloaded or imported offline maps.
- Allow company registration and editing offline.
- Allow locally stored photographs and documents to be viewed.
- Preserve changes until synchronization is available.

I. Synchronization

Provide both:

- Automatic synchronization.
- Manual synchronization through a Sync Now button.

Include synchronization status, pending changes, error notifications, and conflict resolution.

J. Import and export

Support:

- CSV.
- Excel/XLSX.
- JSON.
- GeoJSON.
- KML.
- KMZ.

Provide data validation, column mapping, preview, error reporting, and export of selected records.

K. Settings and administration

Provide settings for:

- Organizations.
- Users.
- Roles and permissions.
- Forms and fields.
- Categories.
- Marker styles.
- Map layers and datasets.
- Import and export.
- Synchronization.
- Storage and backups.
- Audit history.

3. TECHNICAL AND QUALITY EXPECTATIONS

Please ensure that:

- The desktop and web applications share consistent functionality.
- The architecture is scalable and maintainable.
- Company information is stored reliably.
- Map markers always reference the correct company records.
- Custom fields are dynamically rendered.
- Offline changes are not lost.
- Synchronization handles conflicts safely.
- Security and permissions are properly enforced.
- The interface is responsive and easy to navigate.
- The application is thoroughly tested before delivery.


4. DEVELOPMENT APPROACH

I would appreciate a structured development process:

1. Review and confirm all specifications.
2. Prepare the technical architecture.
3. Design the database and API.
4. Develop the core application.
5. Demonstrate the interactive map and company information panel.
6. Demonstrate the dynamic form builder.
7. Implement offline functionality and synchronization.
8. Complete import/export and administration.
9. Test all features.
10. Deliver the finished applications and documentation.

### GeoCorp GIS — Interface & Feature Summary

#### 1. Dashboard
- **Purpose:** Organization overview and quick navigation.
- **Metrics:** Total Companies (and mapped count), Active Forms (with published version), Pending Sync Operations, Sync Conflicts.
- **Widgets:** Companies by Category breakdown, Recently Updated Companies list.
- **Actions / Buttons:** `Add Company`, `Open Map`, `View All` (Companies), `Form Builder`, `Import / Export`, `Sync Centre`.

#### 2. Interactive Map
- **Purpose:** Main geographical interface for displaying and managing company locations (WGS84 / EPSG:4326).
- **Map Features:** Category-colored markers, automatic marker clustering & spiderfying (`leaflet.markercluster`), selected marker highlighting, hover tooltips, GeoJSON layer overlays, metric scale bar, live cursor coordinates.
- **Toolbar & Controls:** Search box, Category filter dropdown, `Markers (N) / Hidden` toggle, `Labels On / Off` toggle, `Company List` toggle, `Add Company`, `Zoom In (+)`, `Zoom Out (-)`, `Reset Default View`, `Fit All Visible Markers`, `Toggle Fullscreen`.
- **Subinterfaces:**
  - **Compact Marker Popup:** Name, category, short description, address, phone/email, coordinates, `View Full Details`, `Edit`.
  - **Collapsible Company List (Left):** Synchronized with map filters; clicking any company centers the map and opens details.
  - **Company Details Panel (Right):** Overview, Location (`Copy` coordinates), Dynamic Custom Fields (auto-rendered by section), Photographs & Documents (thumbnail gallery, lightbox viewer, `Upload`), Record Metadata, `Edit`, `Center`, `Archive`.

#### 3. Companies
- **Purpose:** Tabular company directory for searching, viewing, editing, and archiving records.
- **Columns:** Company Name (with `OFFLINE` badge if pending sync), Category, Location, Coordinates, Actions.
- **Actions / Buttons:** Search input, `Add Company`, `Edit` / `View`, `Archive`.

#### 4. Add / Edit Company (Modal)
- **Purpose:** Dynamic company registration and editing form.
- **Sections:** General Info (Name, Category, Description), Geographical Location (`Choose Location on Map` interactive mini-map picker + manual Latitude/Longitude with WGS84 validation), Dynamic Form Sections (auto-rendered from active published form, including conditional visibility, formulas, ratings, multi-select, and repeating sections).
- **Actions / Buttons:** `Choose Location on Map / Hide Map Picker`, `+ Add Entry` / `Remove` (repeating sections), `Save Company`, `Cancel`.

#### 5. Form Builder
- **Purpose:** 3-panel dynamic form designer requiring no code or database migrations.
- **Panels:**
  - **Left (Field Library):** 20 field types (Short Text, Long Text, Integer, Decimal, Currency, Date, Time, Date & Time, Yes/No, Dropdown, Multi-Select, Email, Telephone, Website URL, Address, Coordinates, Formula, Relationship, Repeating Section, Rating) + `Add Section`.
  - **Center (Form Canvas):** Drag-and-drop field reordering, section ↑/↓ reordering, inline section renaming, `Archive Field` (preserves historical data).
  - **Right (Field Properties):** Display Label, Internal Key, Required toggle, Dropdown Options, Formula Expression.
- **Actions / Buttons:** `Preview / Edit Mode`, `Save Draft`, `Publish Version` (creates immutable version).

#### 6. Map Management (Settings → Map Datasets)
- **Purpose:** Manage geographical datasets and overlays.
- **Actions / Buttons:** Dataset name input, `Import GeoJSON`, Active Layer list with format and size.

#### 7. Import / Export
- **Purpose:** Guided data exchange with coordinate and custom-field support.
- **Export Buttons:** `Export CSV`, `Export GeoJSON`, `Export JSON`, `Export XLSX`, `Export KML`, `Export KMZ`.
- **Import Workflow:** File picker (`.csv`, `.xlsx`, `.json`, `.geojson`, `.kml`, `.kmz`), automatic parsing & preview table, `Confirm Import`.

#### 8. Synchronization Centre
- **Purpose:** Manage offline-first queue and resolve version conflicts.
- **Features:** Online/Offline status banner, last sync timestamp, Pending Local Operations list, Unresolved Conflicts comparison (Local vs. Server).
- **Actions / Buttons:** `Sync Now`, `Keep Local`, `Keep Server` (plus global `Online / Offline Mode` toggle in top bar).

#### 9. Users & Permissions (Settings → Users & Roles)
- **Purpose:** Organization-scoped RBAC and member management.
- **Features:** Organization Members table (Name, Email, Role, Status), backend-enforced permissions (`Admin`, `Form Manager`, `Editor`, `Viewer`).

#### 10. Settings
- **Purpose:** Centralized administration (`SettingsView`).
- **Tabs:** `Users & Roles`, `Map Datasets`, `Audit History` (immutable activity log), `Backup`.

#### 11. Archive / Recycle Bin
- **Purpose:** Non-destructive soft deletion for companies and form fields.
- **Features:** Archiving hides records from active views while preserving historical values and audit logs; `/api/v1/companies/{id}/restore` restores archived records.

#### 12. Backup & Restore
- **Purpose:** Full organization data protection.
- **Actions / Buttons:** `Download Full Backup` (JSON), plus `/api/v1/backup/zip` (complete ZIP with `manifest.json`, companies, forms, audit logs, and binary attachments) and `/api/v1/backup/restore` (validated ZIP restoration).

---

# PART 3 — SOURCE ANNEX: DEVELOPER-REPORTED TECHNICAL BASELINE AND STATUS

The following annex reproduces the corresponding supplied source specification in full. It is retained for detailed control inventories, implementation notes, status reporting, and traceability. Repeated requirements are intentional; consult Part I for the consolidated master structure and use this annex to ensure no source-specific detail is overlooked.

# GEOCORP GIS — COMPLETE CONSOLIDATED TECHNICAL & FUNCTIONAL SPECIFICATION

**Document Type:** Official Technical, Functional, Interface, Database, API & QA Specification  
**Project:** Offline-First Company Mapping & Management System (GeoCorp GIS)  
**Platforms:** Desktop (Tauri: Windows, macOS, Linux) and Web (React + TypeScript PWA)  
**Coordinate Reference System:** WGS84 / EPSG:4326  
**Date:** 2026-11-20  

---

## 1. OVERALL SOFTWARE ARCHITECTURE

### 1.1 System Overview
GeoCorp GIS is a multi-tenant, offline-first Geographical Information System (GIS) and Company Management platform. It combines an interactive map with a dynamic, schema-less form builder, attachment management, role-based access control (RBAC), incremental synchronization, and full organization backup/restoration.

### 1.2 Technology Stack

| Layer | Target Production Architecture | Current Sandbox Implementation | Status |
|---|---|---|---|
| **Frontend UI** | React 19 + TypeScript + Tailwind CSS | React + TypeScript + Tailwind CSS v4 + Vite | **Implemented & Tested** |
| **Web Offline** | PWA Service Worker + IndexedDB (`idb`) | `/sw.js` + `manifest.webmanifest` + IndexedDB | **Implemented & Tested** |
| **Desktop Shell** | Tauri (Windows, macOS, Linux) + SQLite | Not yet packaged | **Not Yet Implemented** |
| **Map Engine** | Leaflet + `leaflet.markercluster` (or MapLibre GL JS where WebGL2 is available) | Leaflet + `leaflet.markercluster` | **Implemented & Tested** |
| **Backend API** | Python + FastAPI (`/api/v1`) | Python + FastAPI (`/api/v1`) | **Implemented & Tested** |
| **Central Database** | PostgreSQL + PostGIS | SQLite (`app.db`) | **Partially Implemented** (SQLite active; PostgreSQL/PostGIS pending) |
| **Local Storage** | SQLite (Desktop) / IndexedDB (Web) | IndexedDB (`geocorp_offline_db`) | **Implemented & Tested** (Web) |

### 1.3 Core Architectural Principles
1. **Dynamic Data:** Custom form fields are stored in JSON (`custom_fields_json`) keyed by stable field identifiers—never requiring physical database column migrations.
2. **Historical Data Preservation:** Archiving a field removes it from active registration forms while preserving all historical values.
3. **Offline-First:** Local writes persist to IndexedDB/SQLite first and queue idempotent operations (`operation_id`, `device_id`, `base_version`) for incremental sync.
4. **Backend-Enforced Security:** Every API endpoint independently verifies JWT authentication, organization membership, and RBAC permissions.

---

## 2. APPLICATION MODULES & FEATURES

| Module | Purpose | Online / Offline | Status |
|---|---|---|---|
| **Dashboard** | Organization KPIs, category distribution, recent records, quick actions | Both | **Implemented & Tested** |
| **Interactive Map** | Spatial visualization, clustering, popups, details panel, layers, filters | Both | **Implemented & Tested** |
| **Company Management** | Registration, editing, search, filtering, archival, restoration | Both | **Implemented & Tested** |
| **Dynamic Form Builder** | 3-panel builder, 20 field types, sections, versioning, field archival | Online (Build) / Offline (Use) | **Partially Implemented** (drag-drop & formula engine pending) |
| **Attachments & Media** | Company logos, photo gallery, lightbox viewer, documents | Both (Online upload; local view) | **Implemented & Tested** |
| **Import / Export** | CSV, XLSX, JSON, GeoJSON, KML, KMZ import & export | Online | **Partially Implemented** (column-mapping wizard & duplicate UI pending) |
| **Sync Centre** | Pending queue, Sync Now, conflict detection & resolution | Both | **Implemented & Tested** |
| **Users, Roles & Orgs** | Multi-org isolation, RBAC roles, user management | Online | **Implemented & Tested** |
| **Audit & Backup** | Immutable audit trail, JSON & ZIP backups with binary attachments | Online | **Implemented & Tested** |
| **Offline Map Manager** | GeoJSON layers (working); MBTiles, PMTiles, GeoPackage, GeoTIFF (pending) | Both | **Partially Implemented** |

---

## 3. COMPLETE INTERFACE SPECIFICATIONS

### 3.1 Global Layout
- **Top Application Bar:** GeoCorp GIS logo, active organization badge, Online/Offline status toggle, Pending Sync badge, logged-in user & role, Sign Out button.
- **Left Navigation Sidebar:**
  1. Dashboard
  2. Interactive Map
  3. Companies
  4. Form Builder
  5. Import / Export
  6. Sync Centre
  7. Settings
- **Notifications:** Toast notifications for saves, syncs, imports, exports, and errors.

### 3.2 Screen-by-Screen Controls
- **Login Screen:** Email, password, Sign In button, quick-fill demo accounts (`admin@geocorp.io`, `editor@geocorp.io`, `viewer@geocorp.io`, `admin@metro.bg`).
- **Dashboard:** Summary cards (Total Companies, Active Forms, Pending Sync, Sync Conflicts), Category breakdown, Recently Updated list, Quick Actions.
- **Interactive Map:** Floating search bar, Category filter, `Markers (N)` toggle, `Labels On/Off` toggle, `Company List` toggle, `Add Company` button, Zoom In/Out, Reset View, Fit All Markers, Fullscreen, Scale bar, Live WGS84 cursor coordinates.
- **Company Details Panel (Right Sidebar):** Header (category badge, name), Actions (`Edit`, `Center`, `Archive`), Overview, Location (with `Copy` coordinates), Dynamic Custom Fields (auto-rendered by section), Photographs & Documents (thumbnail gallery, lightbox, upload), Record Metadata.

---

## 4. DYNAMIC FORM BUILDER

### 4.1 Supported Field Types
- **Implemented in Library:** `text`, `textarea`, `integer`, `decimal`, `currency`, `date`, `time`, `datetime`, `boolean`, `select`, `multiselect`, `email`, `phone`, `url`, `address`, `coordinates`, `formula`, `relationship`, `repeating_section`, `rating`.
- **Builder Capabilities:**
  - 3-panel layout: **Field Library** (left), **Form Canvas** (center), **Field Properties** (right).
  - Add sections, rename sections, add fields, edit labels, toggle required, configure dropdown options.
  - **Preview Mode**, **Save Draft**, **Publish Version** (creates immutable `form_versions` record), and **Archive Field** (sets `archived: true`, preserving historical values).
  - *Pending:* Drag-and-drop reordering, safe formula evaluation engine, and repeating-section sub-table UI.

---

## 5. MAPPING FUNCTIONALITY

- **Engine:** Leaflet + `leaflet.markercluster` (chosen for 100% browser compatibility without requiring WebGL2).
- **Markers:** Category-colored circular markers with company initials; highlighted with a gold/blue ring when selected.
- **Clustering:** Automatic clustering (`maxClusterRadius: 45`) with count badges and `spiderfyOnMaxZoom: true` for overlapping coordinates.
- **Interactions:**
  - **Hover:** Summary tooltip (Name, Category, City).
  - **Click:** Persistent compact popup with **View Full Details** and **Edit** buttons.
  - **Coordinate Picker:** Interactive mini-map inside `CompanyModal` (`Choose Location on Map`) for clicking coordinates directly.
- **Layers:** GeoJSON dataset overlays rendered via `L.geoJSON`.
- *Pending:* MBTiles/PMTiles/GeoPackage/GeoTIFF local tile serving, map rotation plugin, and saved filter presets.

---

## 6. OFFLINE FUNCTIONALITY & SYNCHRONIZATION

- **Local Storage (Web):** IndexedDB (`geocorp_offline_db`) with stores: `companies`, `forms`, `sync_queue`, `meta` (`device_id`).
- **PWA:** `/sw.js` caches app shell assets for offline startup.
- **Synchronization Protocol:**
  1. Offline edits save to IndexedDB immediately and enqueue a `SyncOperation` (`operation_id`, `device_id`, `entity_type`, `entity_id`, `op_type`, `base_version`, `payload`).
  2. `POST /api/v1/sync/push` enforces idempotency via `sync_operations.operation_id` and detects version conflicts (`base_version < server_version`).
  3. Conflicts are recorded in `conflict_records` and resolved in **Sync Centre** (`Keep Local` / `Keep Server`).
- *Pending:* Background attachment binary sync queue and configurable auto-sync interval timer.

---

## 7. DATABASE DESIGN

Core tables (implemented in SQLite; target PostgreSQL + PostGIS):
- `organizations`, `users`, `roles`, `organization_members`
- `forms`, `form_versions`
- `companies` (includes `custom_fields_json`, `form_id`, `form_version`, `version`, `is_archived`, `latitude`, `longitude`)
- `attachments` (includes `checksum`, `storage_path`, `size_bytes`)
- `map_datasets` (`geojson_data`, `format`, `is_active`)
- `sync_operations`, `conflict_records`, `audit_logs`

---

## 8. IMPORT & EXPORT

- **Export (`GET /api/v1/export?format=...`):** Supports `csv`, `json`, `geojson`, `xlsx`, `kml`, and `kmz`. **Implemented & Tested.**
- **Import (`POST /api/v1/import/parse` & `/execute`):** Parses `csv`, `json`, `geojson`, `xlsx`, `kml`, and `kmz` with preview and batch insert. **Implemented & Tested.**
- *Pending:* Interactive column-to-field mapping UI and configurable duplicate-detection rules.

---

## 9. BACKUP & RESTORATION

- **JSON Backup (`GET /api/v1/backup`):** Exports organization companies and forms. **Implemented & Tested.**
- **Complete ZIP Backup (`GET /api/v1/backup/zip`):** Bundles `manifest.json`, `organization.json`, `companies.json`, `forms.json`, `form_versions.json`, `attachments.json`, `audit_logs.json`, and all binary files under `attachments/`. **Implemented & Tested.**
- **ZIP Restoration (`POST /api/v1/backup/restore`):** Validates `manifest.json` and restores forms, companies, and binary attachments. **Implemented & Tested.**

---

## 10. SECURITY & ORGANIZATIONAL MANAGEMENT

- **Authentication:** JWT (`HS256`) accepted via `Authorization: Bearer`, `X-Auth-Token` header, or `?token=` query parameter (for `<img>` and download links).
- **RBAC:** Organization-scoped roles (`Organization Administrator`, `Form Manager`, `Company Editor`, `Viewer`) enforced on every FastAPI route via `require_permission(...)`.
- **Isolation:** All queries filter by `organization_id` from the authenticated user's membership.
- **Audit Trail:** `audit_logs` records user, action, entity, and timestamp for administrative and data mutations.

---

## 11. SETTINGS & CONFIGURATION

Implemented in `SettingsView.tsx`:
- **Users & Roles:** View organization members and assigned roles.
- **Map Datasets:** Import and view GeoJSON layers.
- **Audit History:** View recent organization audit logs.
- **Backup:** Download full organization backup.
- *Pending:* UI for custom category/marker style editor, sync interval configuration, and storage quota management.

---

## 12. API SPECIFICATIONS (`/api/v1`)

- `POST /auth/login`, `GET /auth/me`
- `GET/POST /organizations/users`, `GET /organizations/roles`
- `GET/POST /forms`, `GET/PATCH /forms/{id}`, `POST /forms/{id}/publish`, `POST /forms/{id}/fields/{key}/archive`
- `GET/POST /companies`, `GET/PATCH/DELETE /companies/{id}`, `POST /companies/{id}/restore`
- `POST /attachments`, `GET /attachments/{id}`
- `GET/POST /map-datasets`
- `POST /sync/push`, `GET /sync/pull`, `GET /sync/conflicts`, `POST /sync/conflicts/{id}/resolve`
- `POST /import/parse`, `POST /import/execute`, `GET /export`
- `GET /audit-logs`, `GET /backup`, `GET /backup/zip`, `POST /backup/restore`

OpenAPI interactive documentation is available at `/api/v1/docs`.

---

## 13. TESTING & QUALITY REQUIREMENTS

Automated `pytest` suite (`backend/test_api.py`) — **7/7 Passing**:
1. `test_rbac_and_permissions`
2. `test_organization_isolation`
3. `test_dynamic_form_versioning_and_field_archival`
4. `test_sync_conflict_detection_and_resolution`
5. `test_export_geojson_and_backup`
6. `test_zip_backup_and_restore`
7. `test_xlsx_kml_kmz_export_and_import`

Frontend production build (`npm run build`): **0 TypeScript/Vite errors**.

---

## 14. DEPLOYMENT & INSTALLATION

- **Backend:** `uvicorn main:app --host 0.0.0.0 --port 8000`
- **Frontend:** `npm run dev` (dev) or `npm run build` (static bundle served by Nginx/CDN).
- **Desktop (Planned):** `cargo tauri build` for Windows (`.msi`/`.exe`), macOS (`.dmg`), and Linux (`.AppImage`/`.deb`).

---

## 15. OVERALL DEVELOPMENT STATUS SUMMARY

- **Completed & Verified:** Core Web App, FastAPI Backend, JWT + RBAC, Multi-Org Isolation, Interactive Leaflet Map with Clustering & Coordinate Picker, Company Details Panel with Photo Gallery & Documents, Dynamic Form Builder (20 types + versioning + archival), IndexedDB Offline Queue + Sync Centre + Conflict Resolution, CSV/JSON/GeoJSON/XLSX/KML/KMZ Import & Export, Complete ZIP Backup & Restore, PWA Service Worker, and 7/7 Backend Integration Tests.
- **Remaining for Production Release:** Tauri Desktop Installers, PostgreSQL + PostGIS Migration, MBTiles/PMTiles/GeoPackage/GeoTIFF Tile Serving, Drag-and-Drop Form Reordering, and Category/Marker Style Admin UI.


---

# PART 4 — SOURCE ANNEX: COMPLETE INTERFACE AND FUNCTIONALITY OVERVIEW

The following annex reproduces the corresponding supplied source specification in full. It is retained for detailed control inventories, implementation notes, status reporting, and traceability. Repeated requirements are intentional; consult Part I for the consolidated master structure and use this annex to ensure no source-specific detail is overlooked.

# DEVELOPER SPECIFICATION — COMPLETE INTERFACE AND FUNCTIONALITY OVERVIEW
**Project:** Offline-First Company Mapping & Management System  
**Platforms:** Desktop and Web  
**Operating mode:** Online and Offline  
**User model:** Multiple organizations, users, configurable roles and permissions

## 1. MAIN APPLICATION INTERFACE

Provide a navigation sidebar with the following modules:

1. Dashboard
2. Interactive Map
3. Companies
4. Add Company
5. Form Builder
6. Map Management
7. Import / Export
8. Synchronization
9. Organizations
10. Users & Permissions
11. Settings
12. Archive / Recycle Bin
13. Audit History
14. Backup & Restore

Include global search, user profile, notifications, help and visible online/offline synchronization status. Display modules and actions according to permissions.

## 2. COMPANY MANAGEMENT INTERFACE

**Company List / Database**
- Table and map views.
- Search, filter, sort and pagination.
- Filter by category, location, standard fields and searchable custom fields.
- Select individual or multiple companies.
- Add, View, Edit, Duplicate, Archive, Restore, Delete and Export actions.
- Bulk archive, bulk export and authorized bulk deletion.
- Company detail preview.
- Switch between list and map views.

**Add / Register Company**
- Dynamically generated registration form.
- Sections and custom fields defined by the organization's published form.
- Required-field validation.
- Location selection by map click, manual coordinates or address-based positioning.
- Multiple photographs and document attachments.
- Save, Save as Draft, Cancel and validation feedback.
- Automatically display the saved company on the map.
- Save locally and queue synchronization when offline.

**Company Details**
- Overview.
- All populated standard and custom fields.
- Location and coordinates.
- Contacts and business information.
- Photographs and document attachments.
- Creation and modification information.
- Form version and synchronization status.

Actions: Edit, Duplicate, Archive, Restore, Delete, Export, View on Map, Add Attachment and Close.

**Company Editing**
- Load the applicable form version.
- Edit all authorized fields.
- Add, replace or remove attachments.
- Change geographical position.
- Validate changes.
- Save, Cancel or Save Draft.
- Preserve existing information when forms change.

**Attachments**
- Add multiple images and documents.
- JPG, JPEG, PNG, WebP and PDF support.
- Thumbnail previews and enlarged image viewer.
- File descriptions and metadata.
- Open, download, replace and remove.
- Local storage while offline.
- Protected access and synchronization status.

## 3. ADVANCED DYNAMIC FORM BUILDER

This must be a fully configurable module. Company fields must never be hardcoded.

**Form Manager**
- Create, rename, edit, duplicate and archive forms.
- Assign forms to organizations.
- Manage form permissions.
- Create versions.
- Save Draft, Preview, Publish and Archive.

**Form Designer**
- Add Field.
- Edit Field.
- Rename Field.
- Duplicate Field.
- Remove Field.
- Archive Field.
- Reorder fields by drag-and-drop.
- Add, rename, reorder and remove sections.
- Move fields between sections.
- Preview the complete form.
- Save, Cancel and Publish.

**Supported field types**
- Short text and long text.
- Integer, decimal and currency.
- Date, time and date/time.
- Yes/No and checkbox.
- Single-choice and multiple-choice dropdown.
- Email, telephone and website.
- Address and geographical coordinates.
- Image upload and file attachment.
- Rating.
- Formula/calculated field.
- Relationship field.
- Repeating section.

**Field Configuration**
- Internal field name and display label.
- Description and placeholder.
- Default value.
- Required / Optional.
- Data type.
- Minimum and maximum values.
- Validation rules.
- Dropdown options.
- Visibility and editability.
- Searchable and filterable settings.
- Conditional visibility.
- Section and display order.

**Advanced Form Features**
- Conditional fields and sections.
- Repeating sections for contacts, branches, departments, facilities, products and other repeated information.
- Formula fields.
- Relationships between records.
- Field dependencies and validation.
- Draft and published states.
- Immutable form versions.
- Controlled migration of existing records.

**Critical rule:** Removing a field must default to archiving it, preserving historical values. Permanent deletion must be separately authorized and must check existing records, formulas, reports, filters and dependencies. Adding or removing fields must not require programming, database-column changes or application redeployment.

## 4. INTERACTIVE MAP INTERFACE

**Main Map Screen**
- Interactive map canvas.
- Navigation sidebar and searchable company list.
- Company markers.
- Selected-company popup and details panel.
- Layer selector.
- Map dataset selector.
- Synchronization indicator.

**Map Navigation Controls**
- Mouse-wheel zoom in/out.
- Zoom + and − buttons.
- Click-and-drag panning.
- Full-screen / Exit Full-screen.
- Map rotation.
- Reset North / Reset Orientation.
- Return to Default View.
- Fit All Visible Companies.
- Coordinate display and copy.
- Scale indicator.
- Compass / North Arrow.
- Current location where supported.

**Company Markers**
- Automatic positioning from saved coordinates.
- Custom icons and colors.
- Category-based marker styles.
- Marker selection and highlighting.
- Show / Hide markers.
- Filtering by company fields and categories.
- Clustering of nearby companies.
- Cluster selection and zoom-in.
- Individual selection when companies share coordinates.

**Marker Popup**
Display company name, logo/photo, category, address, coordinates, description and selected custom fields.

Actions: View Full Details, Edit, Archive/Delete, Navigate to Location and Close.

**Full Details Panel**
Display all populated company fields, custom fields, sections, photographs and attachments. Provide Edit, Export, View Location and authorized record-management actions.

**Map Layers**
- Add / Import Layer.
- Enable / Disable.
- Show / Hide.
- Rename.
- Reorder.
- Change priority.
- Remove.
- Configure marker styles and visibility.

**Map Measurement and Search**
- Search companies and geographical areas.
- Search within visible map area or radius.
- Distance measurement.
- Geographical filtering.
- Coordinate inspection.

## 5. MAP DATASET AND OFFLINE MAP MANAGEMENT

**Map Management Interface**
- Add Dataset.
- Import Dataset.
- Download Dataset.
- Activate / Deactivate.
- Enable / Disable.
- Rename.
- Change Priority.
- View Coverage.
- View Zoom-Level Coverage.
- View Storage Usage.
- Remove Dataset.

Support worldwide, country, regional, city and user-defined geographical coverage, subject to installed data.

**Supported map formats:** MBTiles, GeoPackage, PMTiles, GeoJSON and GeoTIFF.

Map datasets must be independently managed from company records and remain accessible after application restart. Show download/import progress, errors, available coverage and storage warnings.

## 6. OFFLINE OPERATION AND SYNCHRONIZATION

**Offline Interface**
- Online / Offline indicator.
- Local company database.
- Offline forms.
- Offline search and filtering.
- Offline company creation and editing.
- Local photographs and attachments.
- Available offline maps.
- Pending operation queue.

**Synchronization Interface**
- Sync Now.
- Automatic Synchronization On/Off.
- View Pending Changes.
- Upload / Download Progress.
- Last Successful Sync.
- View Errors.
- Retry Failed Operations.
- View Synchronization History.

**Conflict Resolution Interface**
- List conflicting records.
- Compare Local and Server versions.
- Display changed fields and users.
- Select local value, server value or manually merged value.
- Save Resolution.
- Retry Synchronization.

Use stable record IDs, device IDs, version tracking, operation IDs and durable queues. Support safe merging of different-field changes and explicit resolution of same-field conflicts. Never silently overwrite or discard user changes. Queue operations must survive application and computer restarts.

**Attachment Synchronization**
- Track upload/download status.
- Resume interrupted transfers.
- Prevent duplicate attachments.
- Verify file integrity.
- Preserve local files until synchronization is confirmed.

## 7. IMPORT / EXPORT INTERFACE

**Supported formats:** CSV, XLSX, JSON, GeoJSON, KML and KMZ.

**Import Workflow**
1. Select File.
2. Analyze File.
3. Map Source Fields to Existing Fields.
4. Create New Fields if authorized.
5. Ignore Unwanted Columns.
6. Validate Data.
7. Preview Results.
8. Confirm Import.
9. Process Import.
10. View Results and Errors.

**Duplicate Detection**
- Identify possible duplicate companies.
- Compare names, identifiers, addresses and available matching fields.
- Show existing and incoming records.
- Choose Skip, Update Existing or Import Separately.
- Allow review before committing.

**Import Job Controls**
- View Progress.
- Cancel.
- Retry where appropriate.
- View Errors.
- Download Error Report.
- Review Import History.

Statuses: Uploaded, Analyzing, Awaiting Mapping, Validating, Ready, Processing, Completed, Completed with Errors, Failed and Cancelled.

**Export Interface**
- Export All.
- Export Selected.
- Export Filtered Results.
- Select Fields.
- Include Coordinates.
- Include Attachments where supported.
- Select Format.
- Generate Export.
- Download.
- View Export History.

Preserve custom-field identifiers, labels, data types, coordinates, relationships and repeating-section values where supported. Do not silently discard information.

## 8. ORGANIZATION MANAGEMENT

**Organization Interface**
- Create Organization.
- View Organizations.
- Edit Organization.
- Configure Organization Details.
- Assign Users.
- Manage Organization Roles.
- Configure Organization Forms.
- Configure Categories.
- Configure Map Preferences.
- Manage Organization Data.
- Archive or deactivate where applicable.

Each organization must have its own configurable forms, fields, users, permissions and company records, with enforced data separation.

## 9. USER, ROLE AND PERMISSION MANAGEMENT

**Users Interface**
- Add User.
- Edit User.
- View User.
- Assign Organization.
- Assign Role.
- Configure Individual Permissions.
- Activate / Deactivate.
- Remove User.
- Reset or manage account access.
- View User Activity.

**Roles Interface**
- Create Role.
- Rename Role.
- Duplicate Role.
- Edit Role.
- Assign Permissions.
- Remove Role.

Example roles: System Administrator, Organization Administrator, Form Manager, Company Editor and Viewer.

**Granular Permissions**
Separate permissions for:
- Organizations.
- Users.
- Roles and permissions.
- Company viewing, creation, editing, archiving and deletion.
- Form creation, editing, publishing and deletion.
- Field creation, editing, archiving and removal.
- Map management and dataset operations.
- Import and export.
- Synchronization.
- Backup and restoration.
- Audit history.
- Settings.

Permissions must be configurable per user or role and scoped to the relevant organization. Enforce permissions on the backend, not just by hiding interface buttons.

## 10. COMPREHENSIVE SETTINGS INTERFACE

Provide a central Settings menu with the following sub-interfaces:

| Settings section | Available operations |
|---|---|
| Organization | View, add, edit organization details |
| Users | Add, edit, deactivate and remove users |
| Roles & Permissions | Create roles, assign and modify permissions |
| Company Forms | Create, edit, duplicate, publish and archive forms |
| Form Fields | Add, label, configure, reorder, archive and remove |
| Form Sections | Add, rename, reorder and remove |
| Field Options | Manage dropdown and multi-select options |
| Categories | Add, edit, rename and remove company categories |
| Marker Styles | Configure marker icons, colors and categories |
| Map Settings | Map sources, projections and default views |
| Map Datasets | Import, download, activate, deactivate and remove |
| Import / Export | Formats, field mappings and defaults |
| Synchronization | Automatic/manual sync and conflict settings |
| Storage | Attachments, cache, database and backups |
| Audit History | Review changes and administrative actions |
| Application Settings | Language, display, date, number and coordinate formats |

Every applicable settings page must provide Add, View, Edit, Save, Cancel, Remove and Restore actions. Destructive operations require confirmation. Changes must be validated, saved transactionally and recorded in audit history.

## 11. ARCHIVE, DELETION, BACKUP AND RESTORATION

**Archive / Recycle Bin**
- View archived companies, forms, fields and other supported records.
- Search and filter archived items.
- View archive details.
- Restore.
- Permanently Delete, subject to authorization.

Archiving must preserve records and historical values and remove archived companies from normal active views while retaining recoverability.

**Permanent Deletion**
- Require a separate permission.
- Display the item and consequences.
- Check dependencies and references.
- Apply retention-policy checks.
- Require explicit confirmation.
- Record the action in audit history.
- Securely remove associated data and attachments according to the agreed retention and backup policy.
- Prevent orphaned files and broken references.

**Backup Interface**
- Create Backup.
- Full Backup.
- View Backup History.
- View Backup Details.
- Download / Store Backup.
- Verify Backup.
- Configure backup settings.

Full backup must include company records, form definitions and versions, archived field definitions, relevant organization configuration, attachments, map metadata, application settings and necessary synchronization recovery metadata.

**Restore Interface**
- Select Backup.
- Validate Backup.
- Preview Contents.
- Confirm Restore.
- Execute Restore.
- View Result / Errors.

Restoration must validate the backup before overwriting existing data. Backups must be protected appropriately, and restoration procedures must be tested.

## 12. AUDIT HISTORY AND NOTIFICATIONS

**Audit History**
- Search and filter activity.
- View user, date, action and affected record.
- Review field-level changes.
- Track company creation, modification, archive, restoration and deletion.
- Track form and field changes.
- Track import/export and synchronization events.
- Track permission and settings changes.

**Notifications**
- Synchronization completed or failed.
- Conflict detected.
- Import/export completed.
- Validation or storage errors.
- Backup and restoration results.
- Permission-related warnings.

## 13. DATABASE, API AND TECHNICAL REQUIREMENTS

**Recommended architecture**
- Desktop: Tauri + React + TypeScript + SQLite.
- Web: React + TypeScript PWA + IndexedDB.
- Map engine: MapLibre GL JS.
- Backend: Python + FastAPI.
- Central database: PostgreSQL + PostGIS.
- Offline maps: MBTiles, GeoPackage and PMTiles.
- Geographical data: GeoJSON and GeoTIFF.
- API: Versioned REST API.

**Database requirements**
- Dynamic field definitions and values, not fixed company columns.
- Stable UUIDs for records and fields.
- Form versioning.
- Organization-level data separation.
- Spatial indexes.
- Attachment metadata and storage references.
- Record versions and synchronization metadata.
- Database migrations and recovery procedures.

**API modules**
- Authentication.
- Organizations.
- Users and permissions.
- Companies.
- Forms and fields.
- Attachments.
- Maps and datasets.
- Import and export.
- Synchronization and conflicts.
- Settings.
- Audit history.

API requirements: validation, pagination, filtering, consistent errors, access control and documentation. Large import/export jobs should run asynchronously.

## 14. SECURITY, TESTING AND QUALITY

**Security**
- Secure authentication and password hashing.
- Session/token protection, expiry and renewal.
- HTTPS.
- Backend permission enforcement.
- Organization-level data isolation.
- Protected local databases and attachments.
- Secure backups.
- File validation and protection against malicious imports.
- Audit logging and retention policies.

**Testing**
- Unit and integration tests.
- Company creation, editing and deletion.
- All field types and advanced form logic.
- Form version compatibility.
- Map controls, markers, clustering and layers.
- Import/export formats and duplicate detection.
- Offline operation and application restart.
- Attachment handling.
- Automatic/manual synchronization.
- Multi-user conflicts.
- Permission and organization isolation.
- Backup and restoration.
- Performance and security testing.
- Desktop and web acceptance testing.

A feature is not complete merely because its screen exists. Functionality, validation, permissions, error handling, tests and documentation must all be completed.

## 15. DEPLOYMENT AND DEVELOPER DELIVERABLES

**Deployment**
- Desktop installers.
- Web deployment over HTTPS.
- Offline PWA support.
- Database migrations.
- Logging and error monitoring.
- Health checks.
- Storage and synchronization monitoring.
- Automated backups.
- Tested restoration.
- Signed desktop installers.

**Required deliverables**
1. Complete source code and version-controlled repository.
2. Desktop and web applications.
3. Backend source code.
4. Database schema and migrations.
5. API/OpenAPI documentation.
6. Installation and deployment instructions.
7. Configuration and backup/restore procedures.
8. Automated tests and acceptance results.
9. User manual.
10. Technical documentation.
11. Maintenance and handover documentation.

## 16. FINAL ACCEPTANCE REQUIREMENT

Every interface, button and action described above must be functional, permission-controlled and tested.

The developer must demonstrate complete workflows—not just screenshots—including:

- Registering and managing companies.
- Creating and modifying dynamic forms.
- Selecting a company marker and opening its full profile.
- Managing map datasets and offline maps.
- Working offline and synchronizing changes.
- Resolving multi-user conflicts.
- Importing records and handling duplicates.
- Managing organizations, users and permissions.
- Backing up, restoring, archiving and securely deleting data.

## Complete field types list

### 1. Text fields

1. Short Text
2. Long Text
3. Email
4. Phone Number
5. URL
6. Name
7. Username
8. Password
9. Description
10. Serial Number
11. IP Address

### 2. Numeric fields

12. Integer
13. Decimal Number
14. Currency
15. Percentage
16. Port Number
17. Rating

### 3. Date and time fields

18. Date
19. Time
20. Date and Time

### 4. Selection fields

21. Yes/No (Boolean)
22. Single-Choice Dropdown
23. Multiple-Choice Dropdown
24. Radio Group
25. Checkbox Group

### 5. Classification fields

26. Status
27. Importance / Priority
28. Type
29. Area

### 6. Location and geographic fields

30. Address
31. Location
32. Geographic Coordinates
33. Latitude
34. Longitude
35. Map Location

### 7. Media and attachment fields

36. Image Upload
37. Photo
38. File Attachment
39. Document Attachment

### 8. Advanced fields

40. Formula / Calculated Field
41. Relationship / Linked Record
42. Repeating Section / Repeating Group

## Additional useful field types

These are worth considering if you're building a flexible database, form builder, or management system:

43. Auto-increment Number
44. Unique Identifier (UUID)
45. Barcode
46. QR Code
47. Color Picker
48. Signature
49. Duration
50. Time Zone
51. Tags
52. Multi-line Rich Text
53. User / Person Reference
54. Multiple Relationship
55. Lookup / Reference Field
56. Created Date
57. Modified Date
58. Created By
59. Modified By
60. Geographical Area / Polygon

## Recommended field type architecture

For a flexible system, I recommend organizing fields into these main categories:

| Category | Number of types |
| --- | --- |
| Text | 11 |
| Numeric | 6 |
| Date & Time | 3 |
| Selection | 5 |
| Classification | 4 |
| Geographic | 6 |
| Media & Attachments | 4 |
| Advanced | 3 |
| Additional | 18 |
| Total | 60 |

---

# PART 5 — SOURCE ANNEX: ADDITIONAL INTERFACE AND 60-FIELD CATALOGUE

The following annex reproduces the corresponding supplied source specification in full. It is retained for detailed control inventories, implementation notes, status reporting, and traceability. Repeated requirements are intentional; consult Part I for the consolidated master structure and use this annex to ensure no source-specific detail is overlooked.


## 1. Dashboard
The central overview and navigation interface.

**Displays:**
- Total companies, active records, archived records, and categories.
- Company statistics and charts.
- Recent activity and changes.
- Synchronization status and pending operations.
- Storage usage and offline status.
- Quick access to frequently used functions.

**Actions and controls:**
- Add Company.
- Open Interactive Map.
- View Companies.
- Import / Export.
- Open Form Builder.
- Manage Users.
- Open Backup & Restore.
- View notifications, alerts, and recent activity.

## 2. Interactive Map
The main geographic interface for viewing and managing company locations.

**Map controls:**
- Zoom in/out, mouse-wheel zoom, drag-to-pan.
- Fullscreen, rotation, north arrow, scale indicator.
- Display coordinates and cursor position.
- Center map, fit all markers, and return to selected location.

**Markers and selection:**
- Display company markers with configurable category colours and icons.
- Marker clustering and automatic expansion at higher zoom levels.
- Spiderfy overlapping markers or display their individual records.
- Select markers, highlight selected companies, and open company details.
- Hover information and marker popups.
- Add, edit, move, and remove company locations.

**Layers and filters:**
- Show/hide map layers.
- Manage company categories and marker styles.
- Search and filter by name, category, status, and available company fields.
- Display imported geographic datasets.
- Save and reuse map filters and viewing preferences.

**Company details panel:**
- View complete company information.
- Edit records and coordinates.
- View photos and attachments.
- Open, archive, or manage the selected company.

## 3. Companies
The central company database and record-management interface.

**Displays:**
- Searchable and filterable company list.
- Company name, category, location, status, and relevant custom fields.
- List and map-based views.
- Record status and modification information.

**Actions:**
- Add a company.
- Open and view company details.
- Edit company information.
- Change category and status.
- Update coordinates and locations.
- Upload, view, and remove attachments.
- Search, filter, sort, and select multiple records.
- Archive and restore records.
- Export selected or filtered records.
- Open the company's location on the map.

## 4. Add Company
A complete company registration and editing interface generated from the active dynamic form.

**Features:**
- Display all configured form sections and fields.
- Support required and optional fields.
- Validate entered information.
- Support conditional fields and calculated values.
- Add multiple contacts, branches, facilities, and other repeating entries.
- Select a location on an interactive map or enter coordinates manually.
- Upload photographs and documents.
- Save drafts and completed records.
- Edit existing company records.
- Display validation errors and confirmation messages.

**Available actions:**
- Save.
- Save and close.
- Cancel.
- Reset where appropriate.
- Add/remove repeating entries.
- Upload, preview, and remove attachments.
- Select or update map location.

## 5. Form Builder
A comprehensive dynamic form creation and management interface.

**Main sub-interfaces:**
- Field Library.
- Form Canvas.
- Field Properties.
- Section Management.
- Form Preview.
- Draft and Published Versions.

**Supported field types:**
## Complete field types list

### 1. Text fields

1. Short Text
2. Long Text
3. Email
4. Phone Number
5. URL
6. Name
7. Username
8. Password
9. Description
10. Serial Number
11. IP Address

### 2. Numeric fields

12. Integer
13. Decimal Number
14. Currency
15. Percentage
16. Port Number
17. Rating

### 3. Date and time fields

18. Date
19. Time
20. Date and Time

### 4. Selection fields

21. Yes/No (Boolean)
22. Single-Choice Dropdown
23. Multiple-Choice Dropdown
24. Radio Group
25. Checkbox Group

### 5. Classification fields

26. Status
27. Importance / Priority
28. Type
29. Area

### 6. Location and geographic fields

30. Address
31. Location
32. Geographic Coordinates
33. Latitude
34. Longitude
35. Map Location

### 7. Media and attachment fields

36. Image Upload
37. Photo
38. File Attachment
39. Document Attachment

### 8. Advanced fields

40. Formula / Calculated Field
41. Relationship / Linked Record
42. Repeating Section / Repeating Group

## Additional useful field types

These are worth considering if you're building a flexible database, form builder, or management system:

43. Auto-increment Number
44. Unique Identifier (UUID)
45. Barcode
46. QR Code
47. Color Picker
48. Signature
49. Duration
50. Time Zone
51. Tags
52. Multi-line Rich Text
53. User / Person Reference
54. Multiple Relationship
55. Lookup / Reference Field
56. Created Date
57. Modified Date
58. Created By
59. Modified By
60. Geographical Area / Polygon

## Recommended field type architecture

For a flexible system, I recommend organizing fields into these main categories:

| Category | Number of types |
| --- | --- |
| Text | 11 |
| Numeric | 6 |
| Date & Time | 3 |
| Selection | 5 |
| Classification | 4 |
| Geographic | 6 |
| Media & Attachments | 4 |
| Advanced | 3 |
| Additional | 18 |
| Total | 60 |

**Field actions:**
- Create and add fields.
- Assign labels and internal identifiers.
- Edit field properties.
- Rename, duplicate, reorder, archive, and remove fields.
- Configure required/optional status.
- Set default values, placeholders, descriptions, and validation rules.
- Configure minimum and maximum values.
- Define dropdown options.
- Configure conditional visibility and field dependencies.
- Create formulas using supported field references.
- Configure linked records and repeating sections.

**Advanced capabilities:**
- Drag-and-drop field and section reordering.
- Organize fields into sections.
- Conditional logic and validation.
- Formula calculations.
- Repeating tables and multiple entries.
- Form preview.
- Save drafts.
- Publish immutable form versions.
- Preserve historical company data when forms change.
- Archive fields without automatically destroying historical values.

## 6. Map Management
The interface for managing geographic datasets, map layers, and offline map coverage.

**Sub-interfaces:**
- Map Dataset Library.
- Layer Management.
- Offline Map Manager.
- Downloaded Map Coverage.
- Storage Management.

**Actions:**
- Import and register map datasets.
- Add, rename, edit, enable, disable, and remove layers.
- Configure layer visibility and ordering.
- Manage GeoJSON datasets.
- Download map coverage for offline use.
- View downloaded regions and coverage boundaries.
- Monitor download progress.
- Cancel, update, or remove downloaded maps.
- Monitor local storage consumption.

**Supported offline map formats:**
- MBTiles.
- PMTiles.
- GeoPackage.
- GeoTIFF.

Downloaded map data must remain available without an internet connection.

## 7. Import / Export
A unified interface for transferring company and geographic data.

**Import workflow:**
1. Select a file.
2. Analyse its contents.
3. Preview detected records.
4. Map source columns to company fields.
5. Validate required fields and coordinates.
6. Detect duplicates.
7. Review errors and warnings.
8. Confirm and execute import.
9. Display an import summary and error report.

**Duplicate management:**
- Detect potential duplicate companies.
- Compare matching records.
- Identify conflicting field values.
- Skip, update, or resolve duplicates according to the selected import policy.
- Prevent unintended duplicate creation.

**Supported formats:**
- CSV.
- XLSX.
- JSON.
- GeoJSON.
- KML.
- KMZ.

**Export actions:**
- Export all or selected companies.
- Export filtered records.
- Export geographic data and coordinates.
- Select available fields where supported.
- Generate downloadable files.
- Display export progress and results.

## 10. Users & Permissions
The interface for managing organizations, users, roles, and access rights.

**Organization management:**
- Create and manage organizations.
- View organization information and membership.
- Manage organization-specific data and settings.

**User management:**
- Create, invite, edit, activate, deactivate, and manage users.
- Assign users to organizations.
- Assign and change roles.
- Manage account access.

**Role and permission management:**
- Organization Administrator.
- Form Manager.
- Company Editor.
- Viewer.
- Configurable granular permissions.

Permissions must control access to viewing, creating, editing, importing, exporting, managing forms, managing users, archiving, restoring, and permanently deleting records.

All access restrictions must be enforced by the backend, not merely hidden in the interface.

## 11. Settings
The central application configuration interface.

**Configuration sections:**
- General application settings.
- Organization settings.
- User and role settings.
- Company categories and statuses.
- Marker colours, icons, and map preferences.
- Default map behaviour.
- Synchronization settings and intervals.
- Offline storage and storage quotas.
- Attachment settings.
- Import/export preferences.
- Security and access settings.
- Notifications.
- Backup and retention settings.

**Actions:**
- View and modify settings.
- Save and reset configurations.
- Configure defaults.
- Manage categories and marker styles.
- Configure synchronization behaviour.
- Review storage usage.
- Manage application preferences.

All settings must persist after closing and restarting the application.

## 12. Archive / Recycle Bin
A dedicated interface for managing archived companies, fields, forms, and other supported records.

**Displays:**
- Archived records.
- Record type and original location.
- Archive date and responsible user.
- Relevant historical information.

**Actions:**
- Search and filter archived items.
- View archived records.
- Restore records to active use.
- Restore multiple selected records where supported.
- Permanently delete eligible records.
- Confirm destructive actions.

Archiving must preserve historical information. Permanent deletion must be a separate, explicitly authorized operation with dependency checks and appropriate safeguards.

## 14. Backup & Restore
The interface for protecting, exporting, and recovering application data.

**Backup features:**
- Create manual backups.
- Configure automatic backups where supported.
- Export organization data.
- Generate complete ZIP backups.
- Include company records, forms, form versions, organization information, attachments, and relevant metadata.
- Include binary attachment files.
- Display backup date, contents, size, and status.

**Restore features:**
- Select and inspect a backup.
- Validate backup structure and integrity.
- Preview contents before restoration.
- Detect missing or incompatible files.
- Restore organizations and supported data.
- Support safe restoration into a new organization or controlled replacement where available.
- Confirm restoration before execution.
- Display progress and restoration results.

Backups and restores must preserve relationships, attachments, and data integrity. Restoration must be protected against partial or unintended data loss.

---

# 15. APPLICATION-WIDE FUNCTIONAL REQUIREMENTS

## Offline Functionality and Synchronization
- Core company, form, and record-management functions must work offline.
- Store local data using IndexedDB in the web application and SQLite in the desktop application.
- Cache application resources for offline startup.
- Queue local changes until synchronization is possible.
- Synchronize records and attachments with the central server.
- Provide automatic and manual synchronization.
- Display online/offline status and pending operations.
- Detect synchronization conflicts.
- Compare local and server versions.
- Provide controlled conflict resolution, including Keep Local and Keep Server.
- Preserve data integrity and prevent duplicate synchronization operations.

## Company and Attachment Management
- Support complete company registration, modification, viewing, and lifecycle management.
- Store custom field values without requiring a database schema change for every new form field.
- Support multiple locations and repeating company information.
- Store photographs and documents as managed attachments.
- Support upload, preview, download, and removal according to permissions.
- Preserve attachments during synchronization, backup, and restoration.

## Database and Backend
- PostgreSQL + PostGIS as the production central database.
- SQLite for desktop local storage.
- IndexedDB for web offline persistence.
- Spatial indexing and geographic queries.
- Versioned REST API under `/api/v1`.
- Authentication, organization isolation, role-based access control, and audit logging.
- Reliable database migrations and recovery procedures.

## Security and Data Protection
- Secure authentication and session management.
- Backend-enforced permissions.
- Organization-level data isolation.
- Protected attachment access.
- Input validation and safe formula evaluation.
- Audit history for important operations.
- Secure backup and restoration.
- Explicit confirmation for destructive actions.
- No unauthorized access to another organization's records.

## Testing and Quality Assurance
- Test every button, control, menu, form field, dialog, and interface.
- Test complete user workflows, not just individual components.
- Verify online and offline operation.
- Test synchronization and conflict resolution.
- Test import, export, duplicate detection, backup, and restoration.
- Test user roles and organization isolation.
- Test database migrations and recovery.
- Verify that all settings and records persist after restarting.
- Test web and desktop applications on their supported platforms.
- Ensure clear loading indicators, validation messages, confirmations, and error handling.

## Deployment and Documentation
- Web application delivered as a responsive Progressive Web App.
- Desktop application packaged with Tauri for Windows, macOS, and Linux.
- Document installation, configuration, updates, and maintenance.
- Provide user instructions for all major interfaces.
- Document offline operation, synchronization, map downloads, and data recovery.
- Provide database, API, backup, and migration documentation.


---

# PART VI — SUPPLEMENTARY REQUIREMENTS, DELIVERY CONTROLS AND SOURCE ANNEXES

## VI.1 Purpose and authority of this part

This part preserves additional requirements and implementation detail from the other project files supplied by the project owner. It is included to reduce the risk that requirements contained in supporting SRS, architecture, backlog, acceptance, decision-register and handoff documents are overlooked.

The consolidated requirements in Parts I–V remain the primary reading structure. This part supplements them and provides source-level traceability. It does not silently resolve contradictions or convert a proposal into an approved decision.

### Rules for using the supplementary material

1. Read Parts I–V first, then use this part to check that no supporting requirement or delivery control has been lost.
2. Treat requirements in the supplied source documents as in-scope unless they are explicitly marked optional, proposed, out of scope, or awaiting a decision.
3. Where two supplied documents conflict, record the conflict in the decision register and obtain an explicit project-owner decision. Do not choose whichever option is easiest to implement.
4. Technical recommendations in source documents are proposals unless expressly approved.
5. Developer-reported implementation status is not acceptance evidence.
6. Repeated requirements are retained for traceability; duplication does not create separate scope items.
7. The developer must maintain a single live requirements traceability matrix linking every requirement to its implementation component, ticket, test and evidence.

## VI.2 Additional implementation controls to apply across the project

The following controls are particularly important because they are expressed as explicit delivery rules in the supporting files:

### A. Ticket definition of done

A development ticket is not complete merely because a screen, mock-up, endpoint or control exists. Before a ticket can be closed, it must:

- Implement the agreed behaviour.
- Enforce backend permissions where applicable.
- Validate inputs and handle errors.
- Preserve user data after recoverable failures.
- Include relevant unit tests.
- Include integration and/or end-to-end tests where applicable.
- Verify offline behaviour where relevant.
- Include database migrations where required.
- Update API and technical documentation.
- Pass regression tests.
- Include evidence in the issue tracker, such as test output, a recording or a reproducible demonstration.

### B. Synchronization protocol details

The synchronization design must explicitly address:

- A unique operation ID and device ID for every queued operation.
- Entity type and entity ID, action, base version, local version, changed fields and timestamp.
- Durable local persistence of operations before network transmission.
- Idempotent server processing.
- Incremental pull using cursors or checkpoints.
- Acknowledgements for successfully applied operations.
- Retention and retry of failed operations.
- Safe merging of non-overlapping field changes.
- Explicit resolution of same-field concurrent changes.
- Tombstones or equivalent deletion metadata so deletions propagate to other clients.
- Checksums and resumable or safely retryable attachment transfer.
- Explicit synchronization and compatibility handling for form definitions and published form versions.

No conflict strategy may silently discard a user's changes or rely on unconditional last-write-wins behaviour.

### C. Additional performance test conditions

The supporting SRS and acceptance plan include these initial engineering targets:

| Measure | Initial target |
|---|---:|
| Desktop startup | Under 5 seconds |
| Typical local search | Under 500 ms |
| Ordinary local record save | Under 1 second |
| Map interaction | Target 60 FPS on supported hardware |
| Visible-region markers | 10,000+ with clustering |
| Company database test dataset | 100,000+ records |
| Initial map render | Under 3 seconds for a normal installed dataset |

Every performance result must state the reference hardware, operating system, dataset size, map style, network state and measurement method. These are targets to validate, not unconditional guarantees.

### D. Additional search and spatial-query capabilities

The supporting requirements identify the following search/query modes, subject to the capabilities and data available:

- Text search across company names and configured custom fields.
- Category, status and custom-field filters.
- Radius/proximity queries.
- Current map viewport queries.
- User-drawn polygon queries.
- Administrative-area queries where suitable boundary data is available.
- Appropriate spatial indexes for central and local data stores.

### E. Additional security and access controls

The authorization design must consider:

- Organization membership and role assignment.
- Optional user-specific permission overrides.
- Field-level permissions where approved by the project owner.
- Delegation of form configuration to designated users or roles; form administration must not be assumed to belong exclusively to a system administrator.
- Backend enforcement for every protected API action.
- Explicit offline session/device policy.
- Protection of local databases, attachments, tokens and backup files, with encryption where appropriate.
- Audit coverage for privileged actions, form publication and field removal, imports/exports, map configuration, synchronization and backup restoration.

### F. Import/export and recovery details

The import workflow must include file analysis, source-to-target field mapping, validation, duplicate detection, preview, explicit execution, a result report, and recovery/rollback where applicable. Duplicate handling must support the approved policies (such as skip, update or import separately); similar names alone must not trigger automatic merging.

Export must support all, selected and filtered records, field selection, geographic attributes and attachments where appropriate. Large jobs may run asynchronously and must expose job status and errors.

### G. Product scope boundary

The supplied project brief does not define a full CRM, invoicing, accounting, route optimization, marketing automation or third-party ERP integration. Those capabilities must not be assumed to be included unless separately approved through change control.

## VI.3 Map-engine and architecture conflict — explicit decision required

The supplied files contain different map-engine directions:

- The consolidated master baseline retains the existing Leaflet implementation and permits a MapLibre proposal where justified.
- The architecture baseline and some development backlog items propose MapLibre GL JS.
- The detailed interface requirements also ask that the existing Leaflet implementation be retained unless there is a clear technical reason to migrate.

This is a genuine source conflict, not an automatic approval to migrate. The developer must provide a documented comparison and, where requested, a proof of concept. The decision must consider the complete required map behaviour, offline formats and serving strategy, rotation, desktop/web compatibility, performance, licensing, maintenance, migration effort and preservation of existing features. The project owner must approve the selected direction before a material migration.

## VI.4 Field catalogue and release scope conflict — explicit decision required

The supplied files describe different field inventories, including a 25-type required catalogue, a developer-reported 20-type library and an expanded catalogue of configuration variants and additional types. Color is mentioned in a detailed technical draft.

The developer must provide one reconciled field-type matrix showing, for every type:

- Canonical field type and any configuration variants.
- Whether it is mandatory in the overall product scope.
- Planned release/milestone.
- Data representation and validation.
- Offline, synchronization, import and export behaviour.
- Search/filter support where applicable.
- Historical form-version compatibility.
- Acceptance test.

No field type may be silently removed from the overall approved scope. The project owner must approve release phasing where it changes delivery scope.

## VI.5 Company locations and form multiplicity — explicit decisions required

The source material includes a single point/company model as well as a preferred parent-company-plus-branches/multiple-locations capability. It also describes organization-specific forms without consistently fixing whether an organization may have one or multiple forms.

The developer must document the consequences of each model and recommend a design before the project owner approves the final data model. If multiple locations are selected, each location must be independently identifiable and mappable while remaining linked to its parent company. If multiple forms are selected, the record-to-form and form-version relationship must be explicit.

## VI.6 Source annexes

The following supplied documents are reproduced below as source annexes. They are included to preserve detailed wording, acceptance conditions, architectural constraints, backlog identifiers and unresolved decisions. They are not independent approvals of conflicting proposals.




---

# SOURCE ANNEX VI-01 — PROJECT_BRIEF.md


**Source file:** `PROJECT_BRIEF.md`  
**Treatment:** Preserved verbatim for traceability. Requirements are subject to the authority and conflict rules in Part VI.1.


# Project brief
## Offline-first company mapping and management system

### 1. Product vision
Build a dependable, professional GIS-enabled company management platform. Users can register and manage companies or other points of interest, locate them on interactive maps, configure their own data-entry forms, work offline, and synchronize shared data when connectivity returns.

### 2. Intended platforms and users
- Desktop application: Windows, macOS and Linux are identified in the detailed technical specification.
- Web application: browser-based React application with PWA/offline capabilities.
- Multi-organization and multi-user operation.
- Organization-designated users and roles can manage forms, fields, maps, settings and records according to permissions.

### 3. Outcomes
1. Users can create, edit, search, archive, restore and view company records.
2. Authorized users can build organization-specific forms without source-code changes.
3. Companies with coordinates appear as interactive map markers.
4. Previously installed or imported map data remains usable offline.
5. Desktop and web clients retain local data and queue offline changes.
6. Changes synchronize automatically and manually with conflict detection.
7. Data can be imported, exported, backed up and restored.
8. Access is isolated by organization and enforced by the backend.

### 4. Scope included
- Interactive map, markers, clustering, map layers and map dataset management.
- Company records, attachments, categories, search, filters and list/map views.
- Advanced dynamic form builder, form publishing and immutable version history.
- Organization, user, role and permission management.
- Desktop SQLite and web IndexedDB local persistence (subject to architecture confirmation).
- Central PostgreSQL/PostGIS data store.
- Offline operation queue, incremental sync, conflict management and status UI.
- CSV, XLSX, JSON, GeoJSON, KML, KMZ and ZIP workflows.
- Audit logs, backups, restore, deployment, documentation and tests.

### 5. Out of scope unless separately approved
The supplied documents do not define a full CRM, invoicing, accounting, route optimization, marketing automation, or third-party ERP integration. These must not be assumed to be included.

### 6. Critical delivery principles
- Dynamic form architecture is foundational; company data must not depend on a fixed list of physical SQL columns.
- Stable field identifiers must preserve data when labels change.
- Archiving is the normal field-removal action; permanent deletion requires authorization and dependency/retention checks.
- Offline synchronization is a first-class system, not a simple database upload.
- Backend permission checks are mandatory.
- Offline map availability is limited to datasets actually installed or imported.
- Map dataset licensing and download restrictions must be respected.
- All requirements need demonstrable acceptance evidence.

### 7. Recommended project sequence
1. Architecture, data model, identity, organization boundaries and local persistence.
2. Settings and permission model.
3. Dynamic form builder and versioning.
4. Company management and attachments.
5. Interactive map and map data management.
6. Search, filters and spatial operations.
7. Import/export and backup/restore.
8. Synchronization integration and conflict resolution.
9. Security, performance, cross-platform QA and release.

The synchronization design should begin during the foundation phase even though full end-to-end integration depends on the company and form data models.


---

# SOURCE ANNEX VI-02 — CONSOLIDATED_SRS.md


**Source file:** `CONSOLIDATED_SRS.md`  
**Treatment:** Preserved verbatim for traceability. Requirements are subject to the authority and conflict rules in Part VI.1.


# Consolidated Software Requirements Specification
## Offline-first company mapping and management system

**Status:** Consolidated baseline for developer review  
**Source baseline:** README.md SRS v3.1 and README 1.md detailed technical specification / draft v3.0

## 1. Product requirements

### 1.1 Platforms
- Desktop application and web application are required.
- Desktop target platforms listed in the detailed specification: Windows, macOS and Linux.
- Web client must support offline-capable operation using browser storage and cached application assets.
- Both clients should share UI components and business rules where practical.

### 1.2 Operating modes
| Mode | Required behavior |
|---|---|
| Online | Use central services and shared data; synchronize changes |
| Offline | Use locally available records, forms, attachments and map datasets; queue writes |
| Reconnected | Upload pending operations, retrieve remote changes, detect and resolve conflicts |

Core company-management functions and navigation over installed map data must not require a continuous server connection.

## 2. Functional requirements

### 2.1 Company management
Users with appropriate permissions must be able to:
- Create, view, edit, duplicate, search, filter, sort, archive, restore and delete company records.
- Register companies from the main navigation, company list or map.
- Save records locally while offline.
- Assign location by manually entered latitude/longitude, map click, or address/geocoding when a suitable online or installed offline service is available.
- Correct automatically assigned coordinates.
- Attach multiple images and documents, add image descriptions, replace/remove attachments, view thumbnails and open larger previews.
- Preserve record metadata: unique ID, organization, form version, creator, timestamps, modifier, deletion/archive state and sync status.

Baseline company information examples include name, category, description, website, email, phone, contact person, logo, country, region, city, street address, postal code, coordinates, company identifier, industry, employee count, opening hours and internal notes. This list is not a fixed schema: custom fields are required.

### 2.2 Dynamic form builder — critical
Authorized users must create and manage organization-specific forms without changing application source code.

Form lifecycle:
1. Create form and sections.
2. Add fields and configure their types/properties.
3. Arrange fields and sections.
4. Configure validation, visibility, editability, searchability and filterability.
5. Configure conditional behavior, formulas, relationships and repeating sections where enabled.
6. Save draft and preview.
7. Validate and publish.
8. Publishing creates an immutable form version.
9. Existing records retain the form version under which they were created.
10. Controlled migration to a newer version must be available.

Field operations:
- Add, rename, relabel, change configuration, reorder, move between sections, duplicate, archive and remove.
- Support any field type in the active form.
- Archiving must preserve historical values.
- Permanent deletion is a separate privileged operation and must check references in records, formulas, reports, filters and dependencies.
- Stable field IDs, not display labels, are used to associate values with fields.
- Type changes must validate existing values and define safe conversion behavior.

Field types explicitly mentioned across the source documents:
- Short text and long text
- Integer, decimal and currency
- Date, time, date-time
- Yes/no and checkbox
- Single-choice and multiple-choice selection
- Email, telephone and website URL
- Address and geographic coordinates
- Image and file attachment
- Rating
- Formula/calculated field
- Relationship/reference field
- Repeating section
- Color appears in the detailed technical draft

The developer must identify which field types are included in the first release and which are later increments; do not silently omit any type from the overall product scope.

### 2.3 Interactive map
The map is a core application surface. Required capabilities include:
- Smooth zoom levels, mouse-wheel zoom, dedicated zoom-in/out controls, reset and fit-visible-companies behavior.
- Click-and-drag panning and appropriate touch gestures.
- Full-screen toggle; preserve map center, zoom and rotation when entering/exiting.
- Map rotation, clockwise/counterclockwise controls, rotation angle and reset-to-north.
- North arrow/compass that reflects map rotation.
- Dynamic scale bar with real-world units and projection/latitude-aware accuracy.
- Dynamic cursor coordinate display; selected-company coordinates; copy coordinates.
- WGS84 / EPSG:4326 company coordinates.
- Company markers, custom icons/colors/category styles, selection/highlighting, visibility controls and clustering.
- Marker popup and full detail panel showing configured company information and attachments.
- Basemaps and overlay layers, with layer add/remove/rename/order/enable/disable controls.
- Geographic search by radius, viewport, drawn polygon, administrative area or proximity where supported.

### 2.4 Offline map and geographic data management
Support map data formats identified in the source:
- MBTiles
- GeoPackage
- PMTiles
- GeoJSON
- GeoTIFF
- KML/KMZ overlays where applicable

Users with permissions can import/install, download where legally permitted, activate/deactivate, rename, reorder, inspect, and remove datasets. Show coverage area, zoom-level coverage, file size/storage consumption and source metadata.

Worldwide coordinates/coverage is a product goal, not a guarantee that all areas are preinstalled. Actual offline coverage is determined by installed/imported datasets. Download workflows must respect provider licensing, attribution, caching and redistribution restrictions and estimate storage before large downloads.

### 2.5 Search and company views
- Company list/table and map views.
- Search across company name and configured custom fields where indexed/supported.
- Filter by category, custom fields and geographic area.
- Sorting, bulk selection, bulk export and confirmed bulk deletion.
- Map viewport and spatial queries should use suitable indexes.

### 2.6 User, organization and permission management
- Multiple organizations and users.
- Organization membership and user lifecycle management.
- Configurable roles and individual permission overrides.
- Field-level permissions are described in the detailed specification and should be designed into the authorization model.
- Form configuration must be delegable to designated users/roles; it must not be reserved exclusively for a system administrator.
- Backend must independently enforce organization and record permissions; hiding UI controls is insufficient.
- Audit important administrative and data operations.

Example permission families: settings, organization, users, roles, forms, fields, maps, import/export, synchronization, backup/restore and audit.

### 2.7 Offline persistence and synchronization
Local persistence:
- Desktop structured data: SQLite.
- Web structured data: IndexedDB and offline application support.
- Local attachments and installed map data must remain available after restart.
- A durable operation queue must survive app restart, machine restart, interrupted network and interrupted sync.
- Device identity, operation identity, base version, changed fields and timestamps must be tracked.

Automatic synchronization:
- On application start when online.
- When connectivity returns.
- At configurable intervals.
- After relevant changes, with batching and network limits.

Manual synchronization:
- Visible “Sync Now” action.
- Show pending uploads/downloads, progress, failures, conflicts, last successful sync and current state.

Conflict handling:
- Do not default to last-write-wins.
- Track record versions and base versions.
- Safely merge non-overlapping field changes.
- Create a conflict when the same field changes concurrently.
- Handle remote deletions, field removals, form version changes and attachment integrity.
- Support idempotent operations, acknowledgements, checkpoints, retry and interrupted-sync recovery.

### 2.8 Import/export
Supported company-data formats:
- CSV, XLSX, JSON, GeoJSON, KML, KMZ and ZIP packages.

Import workflow:
1. Select file.
2. Analyze format and fields.
3. Map source columns/attributes to configured form fields.
4. Create a new field only if the user has permission.
5. Validate values and coordinates.
6. Detect duplicates using configurable rules.
7. Preview results and errors.
8. Confirm execution.
9. Report imported, skipped and failed records.
10. Preserve rollback/recovery and import history.

Duplicate options: skip, update existing, or import as separate record. Similar names alone must not cause automatic merges.

Export:
- All, selected or filtered records.
- Select fields.
- Include geographical data and attachments where appropriate.
- Preserve custom fields and relationships as far as format allows.
- Large jobs may run asynchronously.

### 2.9 Settings, audit, backup and restore
Settings areas include organization, users, roles, permissions, forms, fields, categories, marker styles, map settings/datasets, import/export, synchronization, storage, backups, audit and application preferences.

Provide local and central backup/restore. Backups must include the relevant data, form definitions/versions and attachments. Restore must be tested and protected.

### 2.10 Security, validation and error handling
- Secure authentication, password hashing, session/token expiry and renewal, logout and brute-force protections.
- MFA is identified as optional in the detailed draft.
- HTTPS for server communication.
- Protect local databases, attachments, tokens and backups; apply encryption where appropriate.
- Validate input and uploaded/imported files, including file type and size.
- Enforce organization separation and permissions server-side.
- Audit privileged actions, form publication/field removal, imports/exports, map configuration, sync events and backup restoration.
- Provide actionable errors for authorization, validation, duplicates, invalid coordinates, unsupported/oversized files, storage, network, sync conflicts and database failures.
- Preserve unsaved user data when a save fails; never silently discard user input.

## 3. Non-functional requirements and targets

| Area | Initial target / requirement |
|---|---|
| Desktop startup | Under 5 seconds on supported hardware |
| Typical local search | Under 500 ms |
| Ordinary local record save | Under 1 second |
| Map interaction | Target 60 FPS on supported hardware |
| Visible markers | 10,000+ in visible region with clustering |
| Company database | 100,000+ records as initial target |
| Initial map render | Under 3 seconds for a normal installed dataset (detailed draft) |
| Offline reliability | Core local functions do not require server connection |
| Data integrity | No silent data loss; durable writes and recoverable sync |
| Accessibility | Keyboard navigation, focus indicators, labels, clear validation |
| Localization | Configurable language, date, number and coordinate formats |

Targets must be validated on agreed reference hardware and representative datasets; they are not unconditional guarantees.

## 4. Data and API requirements
- Central database: PostgreSQL + PostGIS.
- Local desktop database: SQLite.
- Web local store: IndexedDB.
- Dynamic field values: flexible JSON-compatible values keyed by stable field IDs; searchable fields may require indexes/projections.
- Spatial indexes and WGS84 point representation.
- Versioned REST API under `/api/v1`.
- OpenAPI documentation, request/response schemas, validation rules and consistent error definitions required before final API implementation.
- API areas: authentication, organizations, users, roles/permissions, forms, fields, companies, attachments, maps/datasets, import, export, sync, audit and settings.
- Use pagination/filtering and cursor-based incremental synchronization for large datasets.

## 5. Required developer deliverables
1. Complete source code and version-controlled repository.
2. Desktop application and web/PWA application.
3. Backend source code and deployment configuration.
4. Database schema and versioned migrations.
5. OpenAPI documentation and API schemas.
6. Dynamic form builder and versioning.
7. Interactive map and map-data management.
8. Offline persistence and synchronization engine.
9. Import/export and backup/restore.
10. User, organization, roles and permission management.
11. Automated tests and test evidence.
12. Installation, deployment, backup/restore and user documentation.
13. Technical architecture and maintenance documentation.

## 6. Source references
This consolidated SRS is based on:
- `README.md`: sections 1–20, particularly architecture, map, company management, dynamic forms, permissions, offline, synchronization, database, API, import/export, security, performance, phases and acceptance.
- `README 1.md`: initial feature specifications; detailed technical architecture; dynamic form builder; company record and map interactions; synchronization; map formats; database/API; development epics and tickets; test and deployment requirements.


---

# SOURCE ANNEX VI-03 — ARCHITECTURE_BASELINE.md


**Source file:** `ARCHITECTURE_BASELINE.md`  
**Treatment:** Preserved verbatim for traceability. Requirements are subject to the authority and conflict rules in Part VI.1.


# Architecture baseline
## Proposed system design — subject to developer validation

### 1. Proposed technology stack
| Layer | Source-proposed technology |
|---|---|
| Shared frontend | React + TypeScript |
| Desktop shell | Tauri |
| Web client | React + TypeScript PWA |
| Map renderer | MapLibre GL JS |
| Backend | Python + FastAPI |
| Central database | PostgreSQL + PostGIS |
| Desktop local database | SQLite |
| Web local database | IndexedDB |
| Map packages | MBTiles, GeoPackage, PMTiles |
| Geographic formats | GeoJSON, GeoTIFF, KML/KMZ |
| API | Versioned REST API |
| Validation | JSON Schema is proposed in detailed draft |
| File storage | Local files plus centralized object/file storage |

The sources describe this as the recommended/proposed stack and allow alternatives with explanation and approval. The developer must provide a decision record before changing any material component.

### 2. Logical architecture
1. **Presentation:** map, company list/detail, dynamic forms, settings, import/export, sync status.
2. **Application services:** company operations, form engine, validation, permissions, GIS operations.
3. **Synchronization:** durable operation queue, device identity, version tracking, push/pull, acknowledgements, conflicts.
4. **Local storage:** SQLite or IndexedDB, local attachments, installed map datasets, cached app assets.
5. **Central services:** FastAPI, authentication, organization/access control, PostgreSQL/PostGIS, centralized files.
6. **External/imported data:** permitted map providers and user-supplied geographic/tabular files.

### 3. Data design principles
- Separate form definitions, immutable form versions, sections, fields, field options/rules and field dependencies.
- Company records reference the form version used at creation.
- Dynamic values reference stable field IDs, never mutable display labels.
- Keep stable system attributes such as company ID, organization ID, form version, timestamps, creator/modifier, deletion marker and sync version outside the dynamic field-value payload.
- Store location as WGS84 coordinates and a PostGIS geography/geometry point.
- Store attachments with metadata, checksum, local path/object reference and synchronization state.
- Index organization ID, company ID, field ID, version and commonly searched custom fields.
- Use spatial indexes; local spatial queries need an appropriate SQLite extension or local indexing strategy.

### 4. Synchronization architecture rules
- Every operation receives a unique operation ID and device ID.
- Operation records include entity type/ID, action, base version, local version, changed fields and timestamp.
- Persist operations before attempting network transmission.
- Server processing must be idempotent.
- Use cursors/checkpoints for incremental pull.
- Acknowledge successfully applied operations.
- Preserve failed operations for retry.
- Merge non-overlapping field updates only where safe.
- Surface same-field concurrent changes for resolution.
- Keep tombstones or equivalent deletion metadata so deletes propagate.
- Protect attachment integrity with checksums and resumable transfer.
- Sync form definitions and published form versions with explicit compatibility handling.

### 5. API areas
Suggested base path: `/api/v1`

| Area | Example resource families |
|---|---|
| Authentication | `/auth/login`, `/auth/refresh`, `/auth/logout` |
| Organizations | `/organizations` |
| Users and roles | `/users`, `/roles`, `/permissions` |
| Forms | `/forms`, `/forms/{id}/versions`, `/forms/{id}/publish` |
| Fields | `/forms/{id}/fields`, `/fields/{id}/archive` |
| Companies | `/companies`, `/companies/search`, `/companies/nearby` |
| Attachments | `/attachments` |
| Maps | `/maps`, `/map-datasets`, `/map-layers` |
| Import/export | `/import/*`, `/export/*` |
| Synchronization | `/sync/push`, `/sync/pull`, `/sync/ack`, `/sync/conflicts` |
| Audit/settings | `/audit`, `/organizations/{id}/settings` |

This is a resource map, not a final API contract. Complete OpenAPI schemas and error definitions are required.

### 6. Deployment outline
Central deployment: FastAPI application, PostgreSQL/PostGIS, file/object storage, HTTPS, logging/monitoring, health checks, database migrations and automated backups.

Clients: signed desktop installers; web application deployed over HTTPS with service worker/PWA offline support. Both clients retain local data when the central server is unavailable.

### 7. Architecture gates before implementation
Developer must present:
- Context and component diagrams.
- Data model / ERD.
- Form versioning and field migration strategy.
- Sync protocol and conflict state machine.
- Offline map licensing and storage strategy.
- Authentication/session model, including offline sessions.
- Threat model and organization-isolation design.
- API contract and migration strategy.
- Deployment topology, monitoring and backup/restore plan.


---

# SOURCE ANNEX VI-04 — FEATURE_CATALOGUE.md


**Source file:** `FEATURE_CATALOGUE.md`  
**Treatment:** Preserved verbatim for traceability. Requirements are subject to the authority and conflict rules in Part VI.1.


# Feature catalogue and module boundaries

## M01 — Platform foundation
**Scope:** React/TypeScript shared application, Tauri desktop shell, PWA web client, shared UI/business packages, CI, test harness and migration framework.  
**Depends on:** Approved architecture.  
**Done when:** Both clients build; local persistence adapters and backend can be exercised by automated tests.

## M02 — Identity, organizations and permissions
**Scope:** Authentication, organization membership, users, roles, individual overrides, field-level access where approved, backend authorization and audit.  
**Depends on:** Platform foundation.  
**Done when:** Unauthorized API calls are rejected and cross-organization data access is prevented by tests.

## M03 — Settings and configuration
**Scope:** Settings navigation and organization, user, role, form, map, storage, synchronization and application settings.  
**Depends on:** M02.  
**Done when:** Only authorized users can view/change each settings area and changes persist/synchronize.

## M04 — Dynamic form builder
**Scope:** Forms, sections, field palette/configuration, validation, conditions, repeating sections, formulas, relationships, preview, draft/publish, immutable versions, archive and permanent-delete safeguards.  
**Depends on:** M02, M03 and data model.  
**Done when:** A permitted user creates and publishes a form; a record created against an older version remains readable after a newer version is published.

## M05 — Company management
**Scope:** Dynamic create/edit forms, record lifecycle, location selection, categories, attachments, detail panel, search/filter/sort, duplicate/archive/restore.  
**Depends on:** M04 and local persistence.  
**Done when:** Company records can be created/edited offline and are immediately available to local map/list views.

## M06 — Interactive map
**Scope:** MapLibre integration, basemap/layers, markers, clustering, popups, details panel, zoom, pan, rotation, north arrow, scale, coordinates, full-screen and map selection.  
**Depends on:** M05 location model and M07 dataset registry.  
**Done when:** Every eligible company marker maps to its stored coordinates and all map controls pass interaction tests.

## M07 — Map data management
**Scope:** Dataset registry, import/install/download, coverage/zoom metadata, size estimates, layer ordering, activation/deactivation, removal, licensing and attribution.  
**Depends on:** Map engine and local file storage.  
**Done when:** Installed/imported datasets remain available after restart and offline; unsupported or unlicensed download behavior is blocked or clearly disclosed.

## M08 — Search and spatial analysis
**Scope:** Text/custom-field search, filters, radius, viewport, polygon and administrative-area queries, spatial indexes.  
**Depends on:** M05 and M06.  
**Done when:** Queries return correct records online and for supported local offline datasets.

## M09 — Import/export
**Scope:** CSV, XLSX, JSON, GeoJSON, KML/KMZ, ZIP, field mapping, validation, duplicate rules, preview, job status, error report and export selection.  
**Depends on:** M04, M05 and M07.  
**Done when:** Round-trip tests preserve supported attributes and coordinates; failures are reported and recoverable.

## M10 — Offline persistence and synchronization
**Scope:** Durable local operation queue, device registration, push/pull, cursor checkpoints, idempotency, retries, automatic/manual sync, conflict UI, attachment sync and form sync.  
**Depends on:** Data model, M02, M04, M05 and attachment storage.  
**Done when:** Two disconnected clients can make independent changes, reconnect, merge safe changes and surface true conflicts without silent overwrite.

## M11 — Backup, restore and audit
**Scope:** Local/central backups, restore validation, audit trail, retention and administrative event history.  
**Depends on:** Data model, storage and security.  
**Done when:** A tested backup can be restored to a clean environment with records, forms and attachments intact.

## M12 — Release engineering and quality
**Scope:** Security, performance, accessibility, cross-platform tests, signed installers, PWA deployment, monitoring, documentation and user acceptance.  
**Depends on:** All release-scope modules.  
**Done when:** Release acceptance scenarios pass and delivery artifacts are handed over.

## Main user interface surfaces
- Main map: navigation sidebar, search, map canvas, markers, zoom controls, compass, scale, coordinates, full-screen, layers, selected-company panel and sync status.
- Companies: list/table, add, search, filters, sorting, bulk selection, export, details and map/list switching.
- Form Builder: field palette, form preview/canvas, field configuration, section management, draft/preview/publish.
- Map Management: dataset list, import/download, coverage, zoom levels, size, source/license and layer order.
- Synchronization: online/offline state, pending uploads/downloads, progress, errors, conflicts and last success.
- Settings: organization, members, roles, forms, maps, storage, sync, backups, audit and preferences.


---

# SOURCE ANNEX VI-05 — EPICS_AND_TICKETS.md


**Source file:** `EPICS_AND_TICKETS.md`  
**Treatment:** Preserved verbatim for traceability. Requirements are subject to the authority and conflict rules in Part VI.1.


# Development backlog
## Proposed epics and ticket identifiers

Use the identifiers below in the issue tracker so requirements, commits, tests and acceptance evidence can be traced.

### EPIC A — Project infrastructure
| ID | Work item | Acceptance outcome |
|---|---|---|
| ARC-001 | React + TypeScript monorepo | Shared packages build |
| ARC-002 | Tauri desktop shell | Installable desktop app |
| ARC-003 | PWA web client | Installable web app with offline shell |
| ARC-004 | Shared UI components | Both clients reuse components |
| ARC-005 | FastAPI backend | Versioned API operational |
| ARC-006 | PostgreSQL + PostGIS | Spatial database operational |
| ARC-007 | SQLite local persistence | Desktop records persist offline |
| ARC-008 | IndexedDB persistence | Web records persist offline |
| ARC-009 | Automated tests and CI | Tests run on changes |
| ARC-010 | Migration framework | Versioned migrations and rollback plan |

### EPIC B — Authentication and permissions
| ID | Work item | Acceptance outcome |
|---|---|---|
| IAM-001 | Authentication | Login/logout work |
| IAM-002 | Organizations | Users belong to organizations |
| IAM-003 | User management | Authorized membership management |
| IAM-004 | Role management | Roles can be managed |
| IAM-005 | Permission engine | Backend-enforced access |
| IAM-006 | User permission overrides | Individual permissions supported |
| IAM-007 | Audit logging | Administrative actions recorded |
| IAM-008 | Offline session handling | Offline access follows approved device/session policy |

### EPIC C — Settings
| ID | Work item | Acceptance outcome |
|---|---|---|
| SET-001 | Settings navigation | Settings sections accessible |
| SET-002 | Organization settings | Organization details configurable |
| SET-003 | User settings | User configuration manageable |
| SET-004 | Role settings | Roles/permissions configurable |
| SET-005 | Form settings | Organization forms manageable |
| SET-006 | Map settings | Map configuration manageable |
| SET-007 | Storage settings | Storage status visible |
| SET-008 | Sync settings | Automatic/manual options configurable |
| SET-009 | Application preferences | Preferences persist |

### EPIC D — Dynamic form builder
| ID | Work item | Acceptance outcome |
|---|---|---|
| FRM-001 | Form database models | Forms/versions persist |
| FRM-002 | Form creation | Authorized users create forms |
| FRM-003 | Field creation | Fields created with stable IDs |
| FRM-004 | Field renaming | Existing values remain linked |
| FRM-005 | Field type selector | Agreed field types available |
| FRM-006 | Field configuration | Properties configurable |
| FRM-007 | Field reordering | Order persists |
| FRM-008 | Form sections | Sections managed |
| FRM-009 | Field removal | Any supported input can be removed from active form |
| FRM-010 | Field archiving | Historical values retained |
| FRM-011 | Permanent field deletion | Dependencies/retention checked |
| FRM-012 | Field validation | Rules enforced |
| FRM-013 | Conditional logic | Conditions behave as configured |
| FRM-014 | Repeating sections | Multiple child entries supported |
| FRM-015 | Formula fields | Safe calculations supported |
| FRM-016 | Relationship fields | Related records selectable |
| FRM-017 | Form preview | Draft can be previewed |
| FRM-018 | Form versioning | Previous versions retained |
| FRM-019 | Form publishing | Published versions synchronize |
| FRM-020 | Form permissions | Only designated users configure forms |

### EPIC E — Company management
| ID | Work item | Acceptance outcome |
|---|---|---|
| CMP-001 | Company database | Records persist |
| CMP-002 | Dynamic registration form | Form generated from configuration |
| CMP-003 | Company creation | Offline creation works |
| CMP-004 | Company editing | Existing information editable |
| CMP-005 | Company deletion | Soft deletion supported |
| CMP-006 | Company duplication | Independent copy created |
| CMP-007 | Company archiving | Archived records recoverable |
| CMP-008 | Company search | Configured fields searchable |
| CMP-009 | Company filters | Custom fields filterable |
| CMP-010 | Attachments | Images/documents stored |
| CMP-011 | Categories | Categories manageable |
| CMP-012 | Company history | Changes auditable |

### EPIC F — Interactive map
| ID | Work item | Acceptance outcome |
|---|---|---|
| MAP-001 | MapLibre integration | Map renders |
| MAP-002 | Offline map rendering | Installed datasets render offline |
| MAP-003 | Company markers | Markers use stored coordinates |
| MAP-004 | Marker selection | Popup opens |
| MAP-005 | Company detail panel | Dynamic fields displayed |
| MAP-006 | Mouse-wheel zoom | Smooth zoom |
| MAP-007 | Map panning | Drag navigation |
| MAP-008 | Zoom controls | Buttons work |
| MAP-009 | Full-screen | Toggle preserves map state |
| MAP-010 | Coordinate display | Cursor/selected coordinates update |
| MAP-011 | Map rotation | Geographical accuracy retained |
| MAP-012 | North arrow | Compass indicates north |
| MAP-013 | Scale indicator | Scale updates accurately |
| MAP-014 | Marker clustering | Large datasets remain usable |
| MAP-015 | Map layers | Layers managed |
| MAP-016 | Geographic search | Spatial queries work |
| MAP-017 | Map location selection | Click assigns coordinates |
| MAP-018 | Map styles | Basemaps/styles configurable |

### EPIC G — Map data management
| ID | Work item | Acceptance outcome |
|---|---|---|
| GIO-001 | Dataset registry | Installed datasets listed |
| GIO-002 | MBTiles import | Compatible files load |
| GIO-003 | GeoPackage import | Supported files load |
| GIO-004 | PMTiles support | Supported files render |
| GIO-005 | GeoTIFF support | Supported raster renders |
| GIO-006 | Online map downloads | Permitted areas downloadable |
| GIO-007 | Area selection | User-defined coverage supported |
| GIO-008 | Dataset removal | Data removed safely |
| GIO-009 | Dataset metadata | Coverage/zoom levels displayed |
| GIO-010 | Worldwide dataset management | Multiple regions supported |

### EPIC H — Import and export
| ID | Work item | Acceptance outcome |
|---|---|---|
| IO-001 | CSV import | Fields mapped and validated |
| IO-002 | XLSX import | Worksheets supported |
| IO-003 | JSON import | Structured values imported |
| IO-004 | GeoJSON import | Point features imported |
| IO-005 | KML/KMZ import | Supported geographic features imported |
| IO-006 | CSV export | Dynamic fields exported |
| IO-007 | XLSX export | Structured workbook generated |
| IO-008 | JSON export | Record structure preserved |
| IO-009 | GeoJSON export | Geographic features generated |
| IO-010 | KML/KMZ export | Company markers exported |
| IO-011 | Field mapping UI | Source fields mapped |
| IO-012 | Duplicate detection | Duplicate handling configurable |
| IO-013 | Import report | Errors/skips reported |
| IO-014 | Complete backup | Records, forms and attachments backed up |
| IO-015 | Restore | Backup restored safely |

### EPIC I — Offline synchronization
| ID | Work item | Acceptance outcome |
|---|---|---|
| SYN-001 | Local operation queue | Changes persist offline |
| SYN-002 | Device registration | Devices uniquely identified |
| SYN-003 | Change tracking | Changed fields recorded |
| SYN-004 | Sync upload | Local changes reach server |
| SYN-005 | Sync download | Server changes reach clients |
| SYN-006 | Automatic sync | Sync occurs when connected |
| SYN-007 | Manual sync | Sync Now works |
| SYN-008 | Operation idempotency | Retries do not duplicate data |
| SYN-009 | Conflict detection | Concurrent edits identified |
| SYN-010 | Conflict resolution UI | Users resolve conflicts |
| SYN-011 | Form synchronization | Form versions synchronize |
| SYN-012 | Attachment synchronization | Files sync reliably |
| SYN-013 | Sync monitoring | Status/errors displayed |
| SYN-014 | Interrupted sync recovery | Sync resumes safely |
| SYN-015 | Tombstone handling | Deletions propagate correctly |

### EPIC J — QA and deployment
| ID | Work item | Acceptance outcome |
|---|---|---|
| QA-001 | Unit tests | Business logic covered |
| QA-002 | API integration tests | API operations validated |
| QA-003 | Migration tests | Migrations verified |
| QA-004 | Offline tests | Core functions work disconnected |
| QA-005 | Synchronization tests | Concurrent operations verified |
| QA-006 | Security tests | Permissions/isolation verified |
| QA-007 | Performance tests | Targets tested on agreed hardware |
| QA-008 | Desktop packaging | Supported installers produced |
| QA-009 | Web deployment | PWA deployed |
| QA-010 | Backup recovery tests | Restore verified |
| QA-011 | Cross-platform tests | Supported desktop platforms verified |
| QA-012 | User acceptance testing | Workflows approved |

## Dependency and sequencing rules
- A precedes all other epics.
- B precedes settings, form administration and protected company operations.
- C and the data model precede full form-builder administration.
- D must be sufficiently implemented before dynamic company registration.
- E provides the record/location model required by F and H.
- G provides installed map datasets required for offline map acceptance.
- I design begins early; end-to-end sync depends on stable data models and attachment handling.
- J runs continuously; production sign-off occurs after all release-scope epics pass.

**Planning note:** The source provides ticket IDs and broad acceptance outcomes, but does not provide estimates, named owners, sprint assignments or fixed calendar dates. These must be supplied by the developer after technical discovery.


---

# SOURCE ANNEX VI-06 — ACCEPTANCE_AND_TEST_PLAN.md


**Source file:** `ACCEPTANCE_AND_TEST_PLAN.md`  
**Treatment:** Preserved verbatim for traceability. Requirements are subject to the authority and conflict rules in Part VI.1.


# Acceptance and test plan

## 1. Definition of done for every ticket
A ticket is not complete merely because a screen or mock-up exists. It must:
1. Implement the agreed behavior.
2. Enforce permissions in the backend where applicable.
3. Validate input and handle errors.
4. Preserve user data on recoverable failures.
5. Include unit tests.
6. Include relevant integration/end-to-end tests.
7. Verify offline behavior where relevant.
8. Include migrations where needed.
9. Update API and technical documentation.
10. Pass regression tests.
11. Include evidence in the issue tracker (test output, recording, or reproducible demonstration).

## 2. Critical end-to-end acceptance scenarios

### AT-01 — Offline company lifecycle
- Install/open the desktop client with no network.
- Open previously synchronized data and an installed offline map.
- Create a company using the published form.
- Assign coordinates, attach images and save.
- Confirm marker appears immediately.
- Restart the app while still offline.
- Confirm record, attachments and marker remain available.

**Pass:** No data loss; no server request required for the tested local workflow.

### AT-02 — Dynamic form lifecycle
- Authorized user creates a form and adds multiple field types.
- Configure required fields, validation, sections and order.
- Preview and publish.
- Create a company record using that version.
- Publish a later version with a new field and changed label.
- Reopen the original record.

**Pass:** Stable field IDs preserve values; old record remains readable against its original form version; migration behavior is explicit.

### AT-03 — Safe field removal
- Archive a field already populated in company records.
- Confirm historical values remain available.
- Attempt permanent deletion while dependencies exist.

**Pass:** Archive preserves values; permanent deletion is blocked or requires approved dependency/retention resolution and explicit authorization.

### AT-04 — Map interaction and accuracy
- Test wheel zoom, buttons, drag, touch where supported, full-screen, rotation, north arrow, scale, cursor coordinates and reset.
- Select a marker and open popup/detail panel.
- Compare marker and record coordinates.

**Pass:** Marker remains geographically aligned and map controls preserve state as specified.

### AT-05 — Offline map persistence
- Import/install a supported map dataset.
- Record its coverage and zoom range.
- Disconnect internet and restart.
- Navigate within the installed coverage.

**Pass:** Map renders without external API calls; UI communicates unavailable coverage outside installed areas.

### AT-06 — Two-client synchronization and conflict
- Client A and B synchronize the same baseline record.
- Disconnect both.
- Change different fields on A and B; reconnect and sync.
- Repeat with both changing the same field.
- Simulate interrupted transfer and retry.

**Pass:** Non-overlapping edits merge safely; same-field conflict is presented; retries are idempotent; no silent last-write-wins overwrite.

### AT-07 — Organization and permission isolation
- Create two organizations and users with different roles.
- Attempt cross-organization API access and unauthorized form/map/admin actions.

**Pass:** Backend denies unauthorized access; no data leakage; audit events recorded where required.

### AT-08 — Import/export round trip
- Import sample CSV, XLSX, JSON, GeoJSON and KML/KMZ files.
- Map fields, preview, validate and handle duplicates.
- Export selected and filtered records with custom fields and coordinates.
- Re-import exported data.

**Pass:** Supported values and locations preserved; rejected rows and reasons are reported; rollback/recovery works.

### AT-09 — Backup and restore
- Create a backup containing company records, forms/versions and attachments.
- Restore to a clean test environment.
- Verify record counts, attachment checksums and form version associations.

**Pass:** Restored dataset is usable and internally consistent.

## 3. Performance test conditions
The source targets are initial engineering goals:
- Startup under 5 seconds.
- Typical local search under 500 ms.
- Ordinary local save under 1 second.
- Target 60 FPS map interaction.
- 10,000+ visible-region markers with clustering.
- 100,000+ company records.
- Initial map render under 3 seconds for a normal installed dataset (detailed draft).

Developer must state hardware, operating system, dataset size, map style, network state and measurement method for each result.

## 4. Release acceptance checklist
- [ ] Desktop build works on agreed supported OS versions.
- [ ] Web/PWA build works in agreed browsers.
- [ ] Organization and user management works.
- [ ] Backend permission and tenant isolation tests pass.
- [ ] Form builder supports agreed field types and advanced behaviors.
- [ ] Form versioning and field archival preserve historical values.
- [ ] Company CRUD, attachments and location workflows work offline.
- [ ] Markers, popups, details and map controls work.
- [ ] Installed map datasets work offline after restart.
- [ ] Import/export formats pass round-trip tests.
- [ ] Automatic and manual synchronization work.
- [ ] Conflicts are detected and resolved without silent overwrite.
- [ ] Audit logs are available.
- [ ] Backup and restore are demonstrated.
- [ ] Security, performance, accessibility and recovery tests pass.
- [ ] Source code, build instructions, deployment and technical documentation are delivered.

Acceptance requires working functionality and test evidence, not screenshots alone.


---

# SOURCE ANNEX VI-07 — OPEN_DECISIONS.md


**Source file:** `OPEN_DECISIONS.md`  
**Treatment:** Preserved verbatim for traceability. Requirements are subject to the authority and conflict rules in Part VI.1.


# Open decisions, assumptions and technical risks
## Resolve these before the developer locks scope, price and schedule

The source documents provide a strong baseline but leave several implementation decisions unresolved or not fully specified. These are not silently decided in this package.

## A. Product and scope decisions
| ID | Decision needed | Why it matters | Proposed action |
|---|---|---|---|
| DEC-01 | Which field types are mandatory in Release 1 versus later? | The source lists core and advanced types, with Color appearing only in the detailed draft. | Developer supplies release matrix; product owner approves. |
| DEC-02 | Can a company have one location or multiple locations/branches? | Early sections model a company point; final acceptance mentions multiple geographical locations. | Confirm parent company + branch/location model or single-point MVP. |
| DEC-03 | Are multiple organization forms supported, or exactly one company form per organization? | Organization-specific forms are clear; multiple form templates are suggested but not fully finalized. | Confirm number/type of forms and record-to-form relationship. |
| DEC-04 | Which browsers and minimum OS versions are supported? | Desktop OS list is present; browser matrix and minimum versions are not. | Define supported matrix and test devices. |
| DEC-05 | What languages and localization requirements apply at launch? | Configurable language/locale is recommended but no languages are specified. | Confirm initial language(s), date/number/coordinate formats. |

## B. Architecture and data decisions
| ID | Decision needed | Why it matters | Proposed action |
|---|---|---|---|
| DEC-06 | Final local web persistence design and browser support. | IndexedDB is specified; service-worker cache, quota handling and browser eviction behavior need design. | Developer proposes PWA storage strategy and recovery/export safeguards. |
| DEC-07 | SQLite spatial strategy. | Source suggests SQLite and local spatial extensions or suitable local indexing. | Choose extension/index approach and document packaging constraints. |
| DEC-08 | Dynamic field storage/indexing model. | JSON-compatible values are required, but search/filter/indexing behavior needs limits and implementation design. | ERD plus indexing strategy for searchable custom fields. |
| DEC-09 | Attachment limits and file policies. | Formats and thumbnails are described, but per-file/record limits, total quotas and retention are not. | Set size limits, MIME sniffing, checksum, antivirus/scanning policy and quota UX. |
| DEC-10 | Authentication and offline identity/session policy. | Central authentication and offline device sessions are mentioned, but expiry/revocation behavior is not fully specified. | Threat model and offline-session policy required. |
| DEC-11 | Data retention, deletion and legal compliance. | Archive/soft-delete and audit are required, but retention periods and jurisdiction are unspecified. | Define retention, export, erasure and backup expiry policies. |

## C. GIS and map decisions
| ID | Decision needed | Why it matters | Proposed action |
|---|---|---|---|
| DEC-12 | Map providers and licensing. | Offline downloads/caching may be restricted; worldwide coverage is a goal, not a guaranteed dataset. | Identify approved providers, attribution and download rights before implementation. |
| DEC-13 | Raster/vector support and GeoTIFF rendering details. | Format list includes multiple tile and raster/vector sources; supported profiles are not defined. | Developer publishes a compatibility matrix and sample test datasets. |
| DEC-14 | Address geocoding and offline address dataset. | Address positioning is conditional on service/data availability. | Decide provider, cost, rate limits and whether offline geocoding is required. |
| DEC-15 | Current-location support. | It appears in the broad SRS but not fully elaborated. | Confirm permission/consent, platform behavior and offline limitations. |

## D. Synchronization and collaboration risks
| ID | Decision needed | Why it matters | Proposed action |
|---|---|---|---|
| DEC-16 | Conflict resolution authority and UX. | Same-field conflicts must be presented, but who chooses/merges and how is not specified. | Define user roles, compare view, merge policy and escalation. |
| DEC-17 | Form version changes while clients are offline. | Old forms must remain compatible; published changes must synchronize safely. | Define migration compatibility, required-field handling and offline publish behavior. |
| DEC-18 | Delete-vs-edit and tombstone retention. | Remote deletions and local edits need deterministic handling. | Define restore/retain policy and tombstone retention window. |
| DEC-19 | Shared data visibility while users are offline. | Offline users cannot see other clients' unsynchronized changes. | Document expected behavior and user messaging. |
| DEC-20 | Sync scale and operational limits. | No expected concurrent users, sync volume or attachment throughput target is given. | Provide workload assumptions and load test plan. |

## E. Project planning decisions
| ID | Decision needed | Why it matters | Proposed action |
|---|---|---|---|
| DEC-21 | MVP boundary and phased releases. | One source prioritizes dynamic forms early; another earlier list puts offline map first; detailed roadmap uses staged releases. | Approve a release scope and dependency-based sequence. |
| DEC-22 | Estimates, budget, team and milestones. | Source contains tickets but no cost/time estimates or owners. | Developer estimates by epic with assumptions and contingency. |
| DEC-23 | Hosting, data residency and operational ownership. | Central server is required, but provider, region, uptime and support are not specified. | Agree hosting owner, deployment environment, monitoring and support model. |
| DEC-24 | Acceptance sign-off roles. | Criteria exist but approver and evidence repository are not defined. | Name product owner and acceptance approver. |

## Main technical risks
1. **Offline synchronization:** highest complexity; poor versioning/idempotency can cause silent data loss.
2. **Dynamic forms:** schema evolution, formulas, repeating sections and field dependencies require careful versioning.
3. **Offline map licensing/storage:** broad geographic coverage can be large and provider restrictions vary.
4. **Web offline storage:** browser quotas and eviction policies differ; local backup/export strategy is essential.
5. **Search across custom fields:** unrestricted dynamic filtering can create performance problems without explicit indexing policy.
6. **Cross-platform desktop packaging:** native map/data libraries and SQLite extensions need OS-specific validation.
7. **Security while offline:** local device access, revoked users and expired credentials need explicit policies.

## Required pre-development workshop outputs
- Approved Release 1 scope.
- Signed architecture decision records.
- ERD and migration plan.
- Sync protocol and conflict UX.
- Map data/provider licensing matrix.
- Security and offline authentication policy.
- API contract outline.
- Milestone estimate, delivery plan and acceptance owner.


---

# SOURCE ANNEX VI-08 — README 1(1).md


**Source file:** `README 1(1).md`  
**Treatment:** Preserved verbatim for traceability. Requirements are subject to the authority and conflict rules in Part VI.1.


# 1. Project Overview

## 1.1 Project Description

Develop an offline-capable interactive mapping application that allows users to manage, visualize, search, and organize companies or other points of interest on a geographical map.

The application should provide functionality similar to Google Maps in terms of map navigation and marker interaction, while focusing on managing custom company information.

Users should be able to create company records through input forms, assign geographical coordinates, attach images, and display all registered companies as interactive markers on the map.

The application must operate without an internet connection after the necessary map data has been downloaded or imported.

## 1.2 Main Objectives

- Display geographical maps without requiring an internet connection.
- Add, edit, delete, and manage company records.
- Display companies as interactive map markers.
- Store detailed information and images for each company.
- Provide intuitive map navigation and visualization tools.
- Import and export company data in multiple formats.
- Preserve all data locally.

# 2. Feature Specifications

## Feature 1: Company Management

### 1.1 Add a Company

The application must provide an input form that allows users to register new companies.

The form should support the following fields:

**Basic information**
- Company name (required).
- Company category.
- Company description.
- Company website.
- Email address.
- Phone number.
- Contact person.
- Company logo.

**Location information**
- Country.
- City.
- Street address.
- Postal code.
- Latitude.
- Longitude.

**Additional information**
- Company identification number.
- Industry.
- Number of employees.
- Opening hours.
- Internal notes.
- Custom user-defined fields.

**Images and attachments**
- Upload multiple photographs.
- Upload company logos.
- Add image descriptions.
- Remove or replace uploaded images.

### 1.2 Form Behavior

- Required fields must be validated before saving.
- Latitude and longitude must be validated.
- Users must be able to enter coordinates manually.
- Users must be able to select a location directly on the map.
- The form must support editing existing records.
- The form must support cancelling an operation.
- The application must automatically save records to local storage or its local database.

### 1.3 Company Record Management

Users must be able to:
- Add companies.
- Edit company information.
- Delete companies.
- Duplicate existing records.
- Search for companies.
- Filter companies by category and other fields.

### 1.4 Acceptance Criteria

A company can be created, saved, edited, and deleted without an internet connection. Its information and images remain available after restarting the application.

---

## Feature 2: Interactive Map and Company Markers

### 2.1 Map Display

The application must display an interactive geographical map.

The map must support:
- Different zoom levels.
- Smooth map navigation.
- Company markers.
- Multiple markers displayed simultaneously.
- Automatic positioning of markers using company coordinates.

### 2.2 Company Markers

Each registered company must be represented by a marker.

Markers should support:
- Customizable icons.
- Different marker colors.
- Different icons based on company categories.
- Marker selection.
- Marker highlighting when selected.

### 2.3 Marker Interaction

When a user clicks on a company marker, a popup or information panel must appear.

The popup should display:

- Company name.
- Company logo or primary image.
- Company category.
- Short description.
- Address.
- Coordinates.
- Phone number.
- Email address.
- Website.
- Other available company fields.
- Associated images.

The popup must also provide actions:
- View full company details.
- Edit company.
- Delete company.
- Navigate to the company's location.
- Close the popup.

### 2.4 Acceptance Criteria

Every saved company with valid geographical coordinates must appear on the map. Selecting its marker must display the corresponding company information.

---

## Feature 3: Mouse-Wheel Zooming

### 3.1 Description

Users must be able to zoom in and out using the mouse scroll wheel.

### 3.2 Functional Requirements

- Scrolling upward must zoom in.
- Scrolling downward must zoom out.
- Zooming must be smooth.
- Zooming must preserve the geographical position beneath the mouse cursor whenever possible.
- The application must enforce minimum and maximum zoom levels.
- Zooming must not interfere with other map interactions.

### 3.3 Acceptance Criteria

Users can zoom continuously using the mouse wheel without requiring additional controls.

---

## Feature 4: Click-and-Drag Map Panning

### 4.1 Description

Users must be able to move around the map by clicking and dragging.

### 4.2 Functional Requirements

- Clicking and holding the left mouse button must activate map dragging.
- Moving the mouse must move the map accordingly.
- Releasing the mouse button must stop movement.
- Panning must be smooth and responsive.
- Panning must not accidentally select or move company markers.
- The application must support appropriate touch gestures if running on touch-enabled devices.

### 4.3 Acceptance Criteria

Users can freely navigate across the available map area using click-and-drag interaction.

---

## Feature 5: Zoom Controls

### 5.1 Description

The application must provide dedicated zoom controls.

### 5.2 Functional Requirements

Display:
- Zoom In (+) button.
- Zoom Out (-) button.

Optional functionality:
- Display current zoom level.
- Provide a reset zoom button.
- Provide a button to fit all company markers within the visible map area.

### 5.3 Acceptance Criteria

Users can change the map zoom level using dedicated buttons independently of mouse-wheel zooming.

---

## Feature 6: Full-Screen Mode

### 6.1 Description

Users must be able to expand the map to occupy the entire available screen.

### 6.2 Functional Requirements

- Provide a full-screen toggle button.
- Enter browser or application full-screen mode.
- Exit full-screen mode using the same button.
- Support the Escape key where supported by the platform.
- Keep map controls accessible in full-screen mode.
- Preserve the current map position, zoom, and rotation when entering or exiting full-screen mode.

### 6.3 Acceptance Criteria

Users can switch between normal and full-screen map views without losing their current map state.

---

## Feature 7: Coordinate Display

### 7.1 Description

The application must display geographical coordinates.

### 7.2 Functional Requirements

- Display the latitude and longitude of the current mouse cursor position.
- Update coordinates dynamically as the mouse moves over the map.
- Display the coordinates of a selected company marker.
- Allow users to copy coordinates.
- Support decimal degrees (DD).
- Optionally support degrees, minutes, and seconds (DMS).
- Allow manual coordinate entry when creating or editing a company.

### 7.3 Display Format

Example:

Latitude: 42.6977

Longitude: 23.3219

### 7.4 Acceptance Criteria

Coordinates are displayed accurately and updated in real time when the cursor moves over the map.

---

## Feature 8: Map Rotation

### 8.1 Description

Users must be able to rotate the map independently of its geographical position and zoom level.

### 8.2 Functional Requirements

- Provide clockwise rotation.
- Provide counterclockwise rotation.
- Support rotation using dedicated buttons.
- Optionally support rotation through mouse gestures or keyboard shortcuts.
- Display the current rotation angle.
- Provide a reset rotation button that returns the map to north-up orientation.
- Preserve the geographical positions of markers during rotation.

### 8.3 Acceptance Criteria

The map can be rotated smoothly without changing company coordinates or losing marker alignment.

---

## Feature 9: Scale Indicator

### 9.1 Description

Display a dynamic map scale indicator.

### 9.2 Functional Requirements

- Display a graphical scale bar.
- Show the corresponding real-world distance.
- Automatically update when the zoom level changes.
- Support meters and kilometers.
- Maintain accuracy at different zoom levels.
- Account for map projection and latitude when calculating distances.

### 9.3 Acceptance Criteria

The scale indicator accurately represents the geographical distance corresponding to its displayed length.

---

## Feature 10: North Arrow / Compass

### 10.1 Description

Display a compass or north indicator on the map.

### 10.2 Functional Requirements

- Display an arrow pointing toward geographical north.
- Update the arrow orientation when the map is rotated.
- Provide an optional reset-to-north interaction.
- Keep the indicator visible in normal and full-screen modes.

### 10.3 Acceptance Criteria

The north arrow always indicates the correct geographical north direction, regardless of map rotation.

---

## Feature 11: Data Export

### 11.1 Description

Users must be able to export company records and associated geographical information into multiple file formats.

### 11.2 Supported Formats

**CSV**
- Export company records as tabular data.
- Include all supported company fields.
- Include latitude and longitude.

**Excel (XLSX)**
- Export company records into spreadsheets.
- Preserve field names and data structure.
- Support multiple worksheets if appropriate.

**JSON**
- Export complete company records.
- Preserve nested fields and custom attributes.
- Include image references or embedded images where appropriate.

**GeoJSON**
- Export geographical features.
- Represent companies as Point geometries.
- Include company attributes as feature properties.

**KML/KMZ**
- Export company locations for use in compatible geographical applications.
- Include marker names and descriptions.
- Support associated marker styles where possible.

### 11.3 Export Options

Users must be able to:
- Export all companies.
- Export selected companies.
- Export filtered results.
- Select the desired export format.
- Choose the export destination.
- Include or exclude specific fields where appropriate.
- Export associated images and attachments.

### 11.4 Acceptance Criteria

Exported files must preserve the geographical coordinates and company attributes and must be readable by compatible applications.

---

## Feature 12: Data Import

### 12.1 Description

Users must be able to import existing company information from external files.

### 12.2 Supported Formats

- CSV.
- XLSX.
- JSON.
- GeoJSON.
- KML.
- KMZ.

### 12.3 Import Workflow

1. User selects an import file.
2. Application analyzes the file.
3. Application identifies available fields.
4. User maps source fields to application fields.
5. Application validates the data.
6. Application displays an import preview.
7. User confirms the import.
8. Application imports valid records into the local database.

### 12.4 Import Validation

The application must:
- Validate geographical coordinates.
- Identify missing required fields.
- Detect duplicate records.
- Identify invalid data.
- Report records that cannot be imported.
- Allow users to review errors before completing the import.

### 12.5 Duplicate Management

When duplicate records are detected, users should be able to choose between:
- Skip duplicate records.
- Update existing records.
- Import as separate records.

### 12.6 Acceptance Criteria

Users can import compatible files and see the imported companies displayed on the map with their corresponding information.

---

# 3. General Application Requirements

## 3.1 Offline Functionality

The application must operate without an active internet connection.

All essential data must be stored locally, including:
- Company records.
- Geographical coordinates.
- Images and attachments.
- User preferences.
- Map data.

The application must not require an external API to display previously downloaded or imported map data.

## 3.2 Local Database

The application should use a local database, preferably SQLite.

The database must support:
- Company records.
- Custom fields.
- Image metadata and references.
- Categories.
- Geographical coordinates.
- Record creation and modification timestamps.

## 3.3 Offline Map Data

The application must support locally stored map tiles or another suitable offline geographical data source.

Users should be able to load or install map datasets independently of the company database.

Map data must remain available after restarting the application.

## 3.4 Performance

- Map interactions must remain responsive.
- Multiple company markers must be supported.
- The application should support large company datasets.
- Image loading should not block map interaction.
- Database operations should not freeze the user interface.

## 3.5 Data Integrity

- Company records must have unique internal identifiers.
- Deleting a company must not leave orphaned image files.
- Coordinates must be stored with sufficient precision.
- Import operations should support rollback or recovery from failure.
- The application should provide a local backup mechanism.

# 4. Initial Development Priorities

Recommended implementation order:

1. Local database and data model.
2. Offline map display.
3. Company creation and editing forms.
4. Company markers and information popups.
5. Map navigation and zoom controls.
6. Coordinate display and map rotation.
7. Scale indicator and north arrow.
8. Data import.
9. Data export.
10. Full-screen mode.
11. Performance optimization and testing.

# 5. Definition of a Successful Application

The application will be considered functionally complete when a user can:

1. Open the application without an internet connection.
2. View an available offline geographical map.
3. Add a company using an input form.
4. Assign geographical coordinates to that company.
5. Attach photographs and additional information.
6. See the company displayed as a marker.
7. Click the marker and view the complete company information.
8. Navigate the map using all supported controls.
9. Rotate the map and identify geographical north.
10. Import existing company datasets.
11. Export company datasets in supported formats.
12. Close and restart the application without losing previously saved data.
# **Detailed Technical Architecture & Software Requirements Specification**

## **Offline Company Mapping Application**

Architecture defined

Desktop + Web

Multi-user

Offline-capable

**Document version:** 2.0 – Technical specification draft

Your architectural choices establish an important direction: this should be a **cross-platform, multi-user geographical information system (GIS) with dynamic data management and offline map capabilities**.

One particularly important requirement is your clarification about forms: the company form must not have a fixed structure. Users must be able to create, rename, modify, reorder, and remove fields according to their own needs.

This changes the database architecture significantly. Instead of designing a database with a fixed list of company columns, we should implement a **dynamic attribute system**, allowing each installation or organization to define its own company data structure.

The following specification incorporates that requirement throughout the architecture.

# **1. Project definition**

## **1.1 Main purpose**

Develop an offline-capable mapping and company management application that allows multiple users to:

- Create and manage company records.
- Define completely customizable company input forms.
- Display companies as interactive geographical markers.
- Store photographs, documents, and additional information.
- Navigate, rotate, zoom, and interact with geographical maps.
- Import and export geographical and tabular datasets.
- Work without a continuous internet connection.
- Share information between multiple users.
- Synchronize locally stored changes when internet connectivity becomes available.

## **1.2 Supported platforms**

[humanIT announces new InfoZoom release, humanIT Software GmbH, Story - PresseBox](https://images.openai.com/static-rsc-4/rac4HK_jsdcuRBhQMLZFmJ6cExgXeqaMWBZVrP0hIfdGsyzgljt1a04OVqbftbP6lCSioY5W7EgA8y7RaAaq_IjSrahSy16vLqK_OrGvT20OJr-vcfPIBipVEf4aQLplF7YtRxizuTDrdNIUMzviKVBlWxVrMa7w_DU1-D-Yqzc?purpose=inline)

**Desktop application**

Windows, macOS, and Linux support.

Local database, map storage, image storage, and offline operation.

[店舗・拠点情報を一元管理｜Area Marker｜ゼンリンデータコム法人向けサービス](https://images.openai.com/static-rsc-4/40dzEnYFSL7gL6Po-wxJ8QsysYhntK_wOUT3bM4l4Yz-5OtPUpBaAOQ0yL25Rm9fQY98YuTfTxZ-kISdJCrrhY2JfIZrzeIhd3TAU1aWjDNN4j__TI2bvdhPADrvFKTLs6UR1Ti6RR1IW5GF_U_7DiM7nV8tgZixWPWE7C3PwK4?purpose=inline)

**Web application**

Runs in a browser.

Local caching, offline editing, and synchronization with the central server.

[Geodatabases on Amazon Web Services—ArcGIS Enterprise on AWS | Documentation for ArcGIS Enterprise](https://images.openai.com/static-rsc-4/Zo5kLIK9tIYA-Oa9KXZ-1-FUDbcmfV-PXGyTDqMlUVwVCxQ2HPFghD5W8Jf7B6IxjGhoG4dDonDicNBloSgx0_LrJUJ_I3LcUTDslbxXykSZcxrWa4t5-tX-ro7ceDnkZRpXVW4bjrUlhO7txnq0l5nINQyjVlVGVBkirUZw97A?purpose=inline)

**Central server**

Shared database, user accounts, permissions, synchronization, and centralized data management.

## **1.3 Recommended technology stack**

| Component              | Recommended technology                    |
| ---------------------- | ----------------------------------------- |
| Frontend               | React + TypeScript                        |
| Desktop framework      | Tauri                                     |
| Web application        | Progressive Web App (PWA)                 |
| Map engine             | MapLibre GL JS                            |
| Local desktop database | SQLite                                    |
| Central database       | PostgreSQL + PostGIS                      |
| Backend API            | Python + FastAPI                          |
| Offline map storage    | MBTiles / GeoPackage                      |
| Image storage          | Local files + server object storage       |
| Synchronization        | REST API + synchronization engine         |
| Authentication         | Secure session/token-based authentication |
| Data validation        | JSON Schema                               |
| Coordinate reference   | WGS84 / EPSG:4326                         |

**Why this architecture?**

React and TypeScript allow us to develop a shared interface for both desktop and browser environments. Tauri provides a desktop application, while PWA technology provides browser-based offline functionality.

PostgreSQL with PostGIS provides advanced geographical database capabilities. SQLite provides local storage for disconnected users.

MapLibre provides the map rendering capabilities needed for zooming, panning, rotation, markers, and map layers.

These are proposed technologies, not mandatory constraints. The architecture should keep business logic independent of the chosen UI framework.

# **2. System architecture**

The application should be divided into five principal layers.

**1. User interface**

Company forms · Map · Search · Settings · Import/export

**2. Application services**

Company management · Dynamic forms · Validation · Permissions · GIS operations

**3. Data synchronization layer**

Offline queue · Conflict resolution · Upload · Download · Version tracking

**4A. Local storage**

SQLite · Map files · Images · Offline queue

**4B. Central storage**

PostgreSQL/PostGIS · Files · Users · Shared data

**5. External data sources**

Downloaded maps · Imported GeoPackages · MBTiles · CSV · Excel · GeoJSON · KML

## **2.1 Operating modes**

The system must support three operating conditions.

| Mode        | Behavior                                                                      |
| ----------- | ----------------------------------------------------------------------------- |
| Online      | Users access shared data and synchronize changes with the server.             |
| Offline     | Users access cached data, create and edit records, and queue changes locally. |
| Reconnected | The application synchronizes pending changes and downloads updates.           |

The system must not depend on a continuous server connection for basic company management or map navigation.

## **2.2 Multi-user architecture**

Each user must have an individual account.

The system should support:

- Shared organization workspaces.
- Multiple users working on the same company database.
- User-specific permissions.
- Record creation and modification history.
- Synchronization between devices.
- Conflict detection.
- Centralized backup.

An important architectural distinction: multiple users working on separate offline copies will not automatically see one another's changes. Those changes must be synchronized through the central server when connectivity returns.

# **3. Detailed feature specifications**

## **Feature 01 – Dynamic company form builder**



Core feature

High priority



[Form Builder | Quixy](https://images.openai.com/static-rsc-4/th-QLTr-a7VV8VCmc9_QwPZkOeTt_R-zRt4OOogZA95i3rlrMeNRs1USjwuSYRdAOUY8I_AXR9QgWnVEId8CZ4Aj4cPdm1qEIj8w2butqKeGOYY3LzqbXiFiXPUmOicpwb1ip4VggtBcgeRgeiCLdQ2ah47_RZqw26gsV98K7JU?purpose=inline)

[help.quixy.com](https://help.quixy.com/en/develop-application/forms/form-builder?utm_source=chatgpt.com)

### **3.1 Description**

The application must provide a configurable form builder that allows authorized users to define the structure of company records.

The form must not be restricted to predefined fields.

Users must be able to create any combination of fields required for their business needs.

### **3.2 Field management**

Users must be able to:

1. Add new fields.
2. Delete existing fields.
3. Rename fields.
4. Change field labels.
5. Change field types.
6. Rearrange field order.
7. Group fields into sections.
8. Mark fields as required or optional.
9. Configure default values.
10. Configure validation rules.
11. Hide or display fields.
12. Duplicate existing fields.
13. Configure field descriptions and help text.
14. Configure field-specific permissions.

### **3.3 Supported field types**

The initial release must support the following types:

| Field type             | Description                       |
| ---------------------- | --------------------------------- |
| Short text             | Names, identifiers, codes         |
| Long text              | Descriptions and notes            |
| Integer                | Whole numbers                     |
| Decimal                | Financial values and measurements |
| Date                   | Calendar date                     |
| Time                   | Time value                        |
| Date and time          | Timestamp                         |
| Checkbox               | True/false                        |
| Single selection       | Dropdown with one choice          |
| Multiple selection     | Select multiple options           |
| Email                  | Email address                     |
| Phone                  | Telephone number                  |
| Website                | URL                               |
| Image                  | Single or multiple photographs    |
| File attachment        | Documents and other files         |
| Geographic coordinates | Latitude and longitude            |
| Address                | Postal address                    |
| Color                  | Color selection                   |
| Rating                 | Numerical or star rating          |
| Relationship           | Reference another record          |
| Formula                | Calculated field                  |

The system should also support future custom field types through an extensible field component architecture.

### **3.4 Field configuration**

Every field should have the following configurable properties:

- Unique field ID.
- Internal field name.
- Display label.
- Field type.
- Description.
- Placeholder.
- Default value.
- Required status.
- Visibility.
- Editable status.
- Validation rules.
- Display order.
- Section assignment.
- Custom options, where applicable.

Example:

```
{
  "id": "field_001",
  "name": "company_name",
  "label": "Company Name",
  "type": "text",
  "required": true,
  "visible": true,
  "editable": true,
  "order": 1,
  "validation": {
    "minLength": 2,
    "maxLength": 200
  }
}
```

### **3.5 Form sections**

Users should be able to organize fields into sections.

For example:

- General information.
- Contact information.
- Location.
- Financial information.
- Business activities.
- Additional information.
- Photographs and documents.

Sections should support:

- Creating sections.
- Renaming sections.
- Deleting sections.
- Rearranging sections.
- Collapsing and expanding sections.

### **3.6 Form builder interface**

The interface should contain three areas:

## **Form builder – conceptual layout**

**Available fields**

Text

Long text

Number

Date

Dropdown

Checkbox

Image

File

Coordinates

**Form preview**

General information

Company name \*

Industry

Description

Conceptual illustration: field palette on the left and configurable form preview on the right.

The user should be able to drag fields from the field palette into the form preview.

Clicking a field should open its configuration panel.

### **3.7 Dynamic database requirements**

The database must not require adding a new physical SQL column every time a user creates a field.

Recommended structure:

- `form_definitions`
- `form_sections`
- `form_fields`
- `companies`
- `company_field_values`

Field definitions must be stored separately from company values.

Each company record must store values linked to field IDs, not just display labels.

This is essential because users may rename fields without losing existing data.

### **3.8 Editing and deleting fields**

When a field is renamed, existing values must remain unchanged.

When a field's type changes, the application must validate whether existing values can be converted.

When a field is deleted:

- The application must request confirmation.
- Existing values must not be silently discarded.
- The user should be able to archive the field or permanently delete it.
- Permanent deletion should require an explicit confirmation.
- The system should preserve audit history where applicable.

### **3.9 Form versioning**

Changes to form structures must be versioned.

For example:

- Version 1: Company name, address, telephone.
- Version 2: Company name, address, telephone, industry.
- Version 3: Company name, address, telephone, industry, employee count.

Older company records must remain accessible when the form changes.

The system must define how new required fields affect existing records. Existing records should not become inaccessible merely because a new mandatory field has been introduced.

### **3.10 Acceptance criteria**

- Users can create an unlimited number of custom fields, subject to practical system resource limits.
- Users can add and remove fields.
- All supported field types can be configured.
- Field order can be changed.
- Fields can be grouped into sections.
- Existing data survives field renaming.
- Form changes do not destroy existing company records.
- Forms remain usable offline.
- Form definitions synchronize between authorized users.

## **Feature 02 – Company registration and record management**

Core feature

[Companies](https://images.openai.com/static-rsc-4/Rw0LRDsWCsnDXUv-78uid-uoMOkj1yZO4N8EkSLfofQweakKW00HPgKnlOUcndQ5mGS-5japuDrAm8c1OhM7cmVEH4iYEw16Yg3UA4wIqP4Np-NRZYvq6emzJMGYPAy50XG9rB-qt1tpahScTAgT_g5z_t9JU5VQ13pexpOIAkM?purpose=inline)

[helpdesk.bitrix24.com](https://helpdesk.bitrix24.com/open/25763843/?utm_source=chatgpt.com)

### **4.1 Description**

The application must provide an input form that enables users to register new companies.

The company registration form must be generated dynamically from the form definition configured in Feature 01.

Users must not be restricted to a predefined company information structure.

### **4.2 Creating a company**

The application must provide an **Add Company** action accessible from:

- The main navigation menu.
- The company management page.
- The map interface.
- A context menu or map location selection.

When the user selects Add Company, the application must open the dynamically generated company registration form.

### **4.3 Registration workflow**

1. User selects Add Company.
2. Application loads the current company form definition.
3. Application generates the corresponding input fields.
4. User enters company information.
5. User selects or specifies the geographical location.
6. User uploads photographs or attachments.
7. Application validates the information.
8. User saves the record.
9. Application creates the company record in the local database.
10. Application displays the company marker on the map.
11. Application queues the record for synchronization if offline.

### **4.4 Location selection**

The user must be able to assign a company's geographical position using three methods:

**Method A – Manual coordinates**

Enter latitude and longitude.

**Method B – Map selection**

Click a location on the map to assign coordinates.

**Method C – Address-based positioning**

Enter an address and use an available geocoding service when online, or an installed offline address dataset when available.

The application must allow users to correct the automatically assigned location manually.

### **4.5 Company record operations**

Every company record must support:

- Create.
- View.
- Edit.
- Delete.
- Duplicate.
- Archive.
- Restore.
- Search.
- Filter.
- Sort.
- Export.

### **4.6 Company photographs and attachments**

Users must be able to attach multiple files to each company.

Requirements:

- Support common image formats: JPG, JPEG, PNG, and WebP.
- Support PDF documents.
- Allow multiple attachments.
- Display image thumbnails.
- Open images in a larger viewer.
- Allow image descriptions.
- Allow image deletion.
- Preserve image metadata.
- Store images locally when offline.

The system should generate thumbnails to improve loading performance.

### **4.7 Company record structure**

A company record must contain:

| Property             | Purpose                                  |
| -------------------- | ---------------------------------------- |
| Company ID           | Unique internal identifier               |
| Form version ID      | Form structure used to create the record |
| Dynamic field values | User-defined company information         |
| Latitude             | Geographical latitude                    |
| Longitude            | Geographical longitude                   |
| Attachments          | Associated images and documents          |
| Created by           | User who created the record              |
| Created at           | Creation timestamp                       |
| Modified by          | Last modifying user                      |
| Modified at          | Last modification timestamp              |
| Sync status          | Local/server synchronization state       |

Latitude and longitude should also be represented as a geographical point in the GIS database.

### **4.8 Acceptance criteria**

A user can create a company using any currently configured form structure, attach images, select a map location, and save the company without internet connectivity.

The company must immediately appear on the map.

## **Feature 03 – Company information popup and detail panel**

### **5.1 Description**

Clicking a company marker must display its information.

The application should provide two presentation modes:

1. Compact popup displayed near the marker.
2. Full company details panel displayed in a sidebar.

### **5.2 Compact popup**

The popup should display:

- Company name.
- Main photograph or logo.
- Primary category, if configured.
- Short description, if configured.
- Address, if available.
- Selected important custom fields.
- Coordinates.

The popup should contain buttons for:

- View details.
- Edit.
- Delete.
- Close.

### **5.3 Full details panel**

The full details panel must display all populated company fields, including custom fields and associated attachments.

The panel should respect the field order and section structure defined in the form builder.

### **5.4 Dynamic behavior**

If a company has 15 custom fields, the panel must display those fields without requiring changes to the frontend code.

Empty optional fields may be hidden by default.

Users with appropriate permissions must be able to edit the record directly from the details panel.

### **5.5 Acceptance criteria**

Selecting a marker displays the correct company information, including dynamically configured fields and associated photographs.

## **Feature 04 – Mouse-wheel zooming**

### **6.1 Functional requirements**

- Scroll upward to zoom in.
- Scroll downward to zoom out.
- Zoom smoothly.
- Use the cursor position as the preferred zoom anchor.
- Enforce minimum and maximum zoom levels.
- Maintain marker alignment during zooming.
- Avoid interfering with page scrolling when the map has focus.

### **6.2 Configurable settings**

- Mouse-wheel zoom enabled/disabled.
- Zoom sensitivity.
- Minimum zoom.
- Maximum zoom.
- Zoom animation duration.

### **6.3 Acceptance criteria**

Zooming works smoothly with the mouse wheel, without moving geographical markers away from their correct locations.

## **Feature 05 – Click-and-drag panning**

### **7.1 Functional requirements**

- Left-click and hold to drag the map.
- Move the map in the direction of mouse movement.
- Release to stop panning.
- Support smooth movement.
- Prevent accidental marker movement.
- Support touch-based panning on compatible devices.

### **7.2 Additional behavior**

- Optional inertia after releasing the mouse.
- Configurable drag sensitivity.
- Cursor changes to indicate dragging.
- Preserve current zoom and rotation.

### **7.3 Acceptance criteria**

The user can navigate the geographical map smoothly without losing marker positions.

## **Feature 06 – Zoom controls**

The map must include dedicated zoom controls.

| Control      | Function                    |
| ------------ | --------------------------- |
| +            | Zoom in                     |
| -            | Zoom out                    |
| Reset        | Restore default zoom        |
| Fit all      | Display all company markers |
| Current zoom | Display current zoom level  |

The Fit All function must calculate the geographical bounds of all currently visible companies.

It must account for marker sizes and map interface margins.

Users should be able to select whether Fit All applies to all companies or only filtered companies.

## **Feature 07 – Full-screen mode**

### **Functional requirements**

- Enter full-screen mode.
- Exit full-screen mode.
- Preserve map position.
- Preserve zoom.
- Preserve rotation.
- Maintain map controls.
- Maintain marker popups.
- Support Escape to exit where permitted.
- Adapt layout to the available screen size.

The application should distinguish between browser full-screen mode and a full-screen map panel within the application.

## **Feature 08 – Coordinate display**

### **Functional requirements**

The application must provide a coordinate display panel.

It must support:

1. Current mouse position.
2. Selected company coordinates.
3. Manually entered coordinates.
4. Coordinates copied to the clipboard.

Supported coordinate formats:

- Decimal Degrees (DD).
- Degrees, Minutes, Seconds (DMS).
- Optionally, Degrees and Decimal Minutes (DDM).

Default coordinate reference system: WGS84 (EPSG:4326).

Example:

**Coordinate display**

Latitude

# **42.6977°**

Longitude

# **23.3219°**

&#x20;Copy coordinates

Coordinates must update dynamically as the cursor moves across the map.

## **Feature 09 – Map rotation**

### **Functional requirements**

- Rotate clockwise.
- Rotate counterclockwise.
- Display current rotation angle.
- Reset to north-up orientation.
- Support keyboard shortcuts where appropriate.
- Preserve marker positions.
- Preserve geographic accuracy.
- Update the compass indicator.

The map rotation must be implemented using the map engine's native camera rotation functionality.

Rotation must not change the underlying geographical coordinates.

## **Feature 10 – Scale indicator**

### **Functional requirements**

Display a dynamic graphical scale bar.

The scale bar must:

- Update automatically when zoom changes.
- Reflect the current map projection.
- Account for latitude.
- Display meters and kilometers.
- Support different map rotation angles.
- Remain accurate at different zoom levels.

The system should use the map engine's scale calculations rather than a fixed pixel-to-distance conversion.

## **Feature 11 – North arrow / compass**

### **Functional requirements**

The map must display a north arrow.

The arrow must:

- Indicate geographical north.
- Rotate in response to map rotation.
- Be visible in full-screen mode.
- Support resetting map orientation when clicked.
- Remain correctly oriented when zooming or panning.

The north arrow and scale indicator should be positioned independently so that users can configure their placement.

## **Feature 12 – Data export**

Import/export module

### **12.1 Supported export formats**

| Format  | Purpose                          |
| ------- | -------------------------------- |
| CSV     | Tabular company data             |
| XLSX    | Excel spreadsheet                |
| JSON    | Complete structured data         |
| GeoJSON | Geographical point features      |
| KML     | Geographic data exchange         |
| KMZ     | Compressed KML                   |
| ZIP     | Complete dataset and attachments |

### **12.2 Export options**

Users must be able to export:

- All companies.
- Selected companies.
- Filtered companies.
- Companies from a particular category.
- Companies within a selected geographical area.
- All company information and attachments.

### **12.3 Dynamic field support**

The export engine must read the current form definition and include custom fields.

Field labels should be included in human-readable exports, while stable field identifiers should be preserved in structured exports where appropriate.

### **12.4 Full backup**

The application should also provide a complete backup option containing:

- Company records.
- Form definitions.
- Form versions.
- Images.
- Attachments.
- Categories.
- Relevant user configuration.
- Database metadata.

A full backup must be distinguishable from an ordinary company export.

### **12.5 Acceptance criteria**

Exported data must preserve all selected company attributes, coordinates, and associated attachments according to the selected export format.

## **Feature 13 – Data import**

### **13.1 Supported formats**

- CSV.
- XLSX.
- JSON.
- GeoJSON.
- KML.
- KMZ.
- ZIP containing supported datasets.

### **13.2 Import process**

1. **Select file**

   User selects a local file.
2. **Analyze file**

   Application detects format, structure, fields, and records.
3. **Map fields**

   User maps source columns to existing or new application fields.
4. **Validate**

   Application checks required values, data types, coordinates, and duplicates.
5. **Preview**

   Display records before importing.
6. **Import**

   Save valid records and attachments.
7. **Report**

   Display imported records, skipped records, and errors.

### **13.3 Field mapping**

This is especially important because your application supports user-defined fields.

For example, an imported Excel file might contain:

| Imported column | Application field   |
| --------------- | ------------------- |
| Business        | Company Name        |
| Tel             | Telephone           |
| GPS Lat         | Latitude            |
| GPS Lon         | Longitude           |
| Sector          | Industry            |
| Employees       | Number of Employees |

If a source field does not exist, the user should be able to create a new field during the import process, provided they have permission.

### **13.4 Duplicate detection**

Duplicate detection should support:

- Internal company ID.
- External identifier.
- Exact name and address.
- Configurable matching rules.
- Optional proximity-based geographical matching.

The application must not automatically merge potentially different companies based solely on similar names.

### **13.5 Import error handling**

The system must provide an error report showing:

- Row number.
- Field name.
- Invalid value.
- Reason for rejection.
- Suggested correction.

The import process should support transactional rollback.

# **4. Multi-user management and synchronization**

Essential architectural component

This is one of the most important parts of the project.

Since multiple users will work with the same company database, the application needs a synchronization mechanism that works reliably even when users are disconnected.

## **Feature 14 – User accounts and permissions**

### **14.1 User management**

The application must support:

- Creating user accounts.
- Editing user profiles.
- Deactivating accounts.
- Password management.
- Login and logout.
- Password recovery when online.
- User activity history.
- Organization membership.

### **14.2 User roles**

Recommended initial roles:

| Role                | Permissions                                  |
| ------------------- | -------------------------------------------- |
| Super administrator | Full system access                           |
| Administrator       | Manage users, forms, companies, and settings |
| Editor              | Create and edit companies                    |
| Contributor         | Create records and edit permitted records    |
| Viewer              | Read-only access                             |

Permissions should also be configurable individually.

For example, an administrator may allow a user to edit company details but prevent them from deleting records or modifying form structures.

### **14.3 Field-level permissions**

The application should support permissions at the field level.

For example:

- All users can view company names.
- Only administrators can edit company identification numbers.
- Only designated users can modify financial information.
- Certain fields may be hidden from specific user groups.

### **14.4 Acceptance criteria**

Users must only be able to perform actions permitted by their roles and assigned permissions.

## **Feature 15 – Offline synchronization**

### **15.1 Description**

Each device must maintain a local copy of the necessary application data.

Users should be able to work without an internet connection and synchronize their changes when connectivity returns.

### **15.2 Synchronization behavior**

When offline:

- New companies are saved locally.
- Edited companies are saved locally.
- Deleted records are marked for synchronization.
- Form changes are queued if the user has permission.
- Images and attachments are stored locally.
- Pending operations are tracked.

When online:

- The application checks server connectivity.
- Pending changes are uploaded.
- Updated server records are downloaded.
- Conflicts are detected.
- Successful synchronization is recorded.

### **15.3 Synchronization status**

Every record should have a synchronization status.

**Synchronization states**

Illustrative examples

Synchronized

Synced

Waiting for upload

Pending

Synchronization running

Syncing

Conflict detected

Conflict

### **15.4 Conflict resolution**

A conflict occurs when two users modify the same record while disconnected.

The application must not silently overwrite information.

Recommended resolution options:

1. Keep the server version.
2. Keep the local version.
3. Review both versions.
4. Manually merge individual field values.

The application should retain a history of conflicting changes.

For different fields modified independently, the system may automatically merge the changes.

For the same field modified by multiple users, manual resolution should be available.

### **15.5 Synchronization architecture**

Use a change-based synchronization mechanism.

Each change should include:

- Record ID.
- Operation ID.
- User ID.
- Device ID.
- Record version.
- Modification timestamp.
- Changed fields.
- Operation type.
- Form version.

Synchronization must be idempotent: repeating an upload must not create duplicate records or apply the same operation twice.

### **15.6 Important consideration: Dynamic forms and synchronization**

Form definitions must also be synchronized.

For example:

- Administrator adds a field.
- The new field definition is uploaded.
- Other devices receive the updated form definition.
- Existing company records remain intact.
- Users can begin entering values into the new field.

The system must handle cases where an offline user is still using an older form version.

# **5. Offline geographical map management**

## **Feature 16 – Map data download and import**

[docs.touchgis.app](https://docs.touchgis.app/offline-maps?utm_source=chatgpt.com)

### **16.1 Description**

Users must be able to obtain offline geographical map data through two methods:

- Download geographical areas from an online map source.
- Import existing geographical map files.

### **16.2 Supported map formats**

Recommended initial support:

| Format     | Purpose                            |
| ---------- | ---------------------------------- |
| MBTiles    | Offline raster or vector tiles     |
| GeoPackage | Geographical datasets and tiles    |
| PMTiles    | Portable tiled map datasets        |
| GeoJSON    | Vector geographical features       |
| KML/KMZ    | Geographical features and overlays |
| GeoTIFF    | Raster geographical data           |

The application should distinguish between basemaps and geographical overlays.

For example, a basemap can show streets and terrain, while a separate overlay can show administrative boundaries or user-imported geographical information.

### **16.3 Download workflow**

1. User opens Map Management.
2. User selects Download Map.
3. User selects a geographical area.
4. User chooses available zoom levels.
5. Application calculates the approximate download size.
6. User confirms.
7. Application downloads the map data.
8. Application validates the downloaded dataset.
9. Application stores it locally.
10. The map becomes available offline.

### **16.4 Map management**

Users must be able to:

- Install map datasets.
- Remove map datasets.
- View available map areas.
- View dataset sizes.
- View supported zoom levels.
- Activate or deactivate map layers.
- Select the active basemap.
- Import new map files.

### **16.5 Map licensing**

Downloaded map datasets must comply with the licensing requirements of their sources.

The application must not assume that every online map service permits unrestricted downloading, offline caching, or redistribution.

### **16.6 Acceptance criteria**

A user can install a map dataset, disconnect from the internet, restart the application, and continue using the downloaded map.

# **6. Detailed database architecture**

The database design must support dynamic forms, geographical information, multiple users, and offline synchronization.

I recommend separating the system into logical database modules.

## **6.1 Core database entities**

## **Logical database structure**

**Organizations and users**

`organizations`

`users`

`organization_members`

`roles`

`permissions`

**Dynamic form definitions**

`form_definitions`

`form_versions`

`form_sections`

`form_fields`

`field_options`

**Company records**

`companies`

`company_field_values`

`company_attachments`

`company_categories`

**Synchronization and audit**

`devices`

`sync_operations`

`sync_checkpoints`

`record_versions`

`audit_logs`

**Map management**

`map_datasets`

`map_layers`

`map_styles`

`user_map_preferences`

## **6.2 Proposed company database structure**

The `companies` table should contain stable system-level information:

| Column          | Type                   | Purpose                       |
| --------------- | ---------------------- | ----------------------------- |
| id              | UUID                   | Unique company identifier     |
| organization_id | UUID                   | Owning organization           |
| form_version_id | UUID                   | Applicable form version       |
| name            | TEXT                   | Optional indexed display name |
| latitude        | DOUBLE                 | Latitude                      |
| longitude       | DOUBLE                 | Longitude                     |
| location        | GEOGRAPHY(POINT, 4326) | Spatial representation        |
| created_by      | UUID                   | Creator                       |
| created_at      | TIMESTAMP              | Creation date                 |
| updated_at      | TIMESTAMP              | Modification date             |
| deleted_at      | TIMESTAMP              | Soft deletion                 |
| version         | INTEGER                | Record version                |

The name column is a convenient indexed field for basic search. Its value should be derived from a configured primary company-name field rather than treated as a second independent source of truth.

Other company attributes should be stored dynamically.

## **6.3 Dynamic values**

The `company_field_values` table should contain:

| Column     | Purpose            |
| ---------- | ------------------ |
| id         | Unique value ID    |
| company_id | Associated company |
| field_id   | Dynamic field ID   |
| value_json | Stored field value |
| updated_at | Last modification  |

Use JSON-compatible typed values, with validation against the field definition.

For example:

```
{
  "company_id": "company-uuid",
  "values": {
    "field_001": "Example Company Ltd",
    "field_002": "Technology",
    "field_003": 125,
    "field_004": true,
    "field_005": "2026-11-20"
  }
}
```

This makes the database flexible enough to support different company structures without changing its physical schema.

## **6.4 Dynamic field types and indexing**

The application should not rely exclusively on a single JSON field for every query.

Recommended approach:

- Store flexible values in JSON-compatible records.
- Maintain searchable indexes for commonly queried fields.
- Use full-text search for text fields where appropriate.
- Use PostGIS indexes for geographical searches.
- Index organization ID, company ID, field ID, and synchronization version.

For frequently filtered custom fields, the application should support configurable indexes or database projections.

# **7. Application modules and navigation**

I recommend the following main application structure.

## **Main application navigation**

**Map**

Interactive geographical view

**Companies**

Company database and management

**Form Builder**

Create and configure dynamic fields

**Map Management**

Import, download, and manage maps

**Import / Export**

Data exchange and backups

**Users & Permissions**

Accounts, roles, and access

**Synchronization**

Offline changes and conflicts

**Settings**

Application preferences

## **7.1 Main map screen**

The main map screen should contain:

- Navigation sidebar.
- Map canvas.
- Search field.
- Company markers.
- Zoom controls.
- Compass.
- Scale indicator.
- Coordinate display.
- Full-screen button.
- Layer selector.
- Selected-company information panel.
- Synchronization indicator.

The user should be able to open and close the side panels without interrupting map navigation.

## **7.2 Company management screen**

The company management page should provide:

- Table/list of companies.
- Add company button.
- Search.
- Filters.
- Sorting.
- Bulk selection.
- Bulk deletion with confirmation.
- Bulk export.
- Company editing.
- Company detail preview.

Users should be able to switch between list view and map view.

# **8. API architecture**

The backend should expose a versioned REST API.

This ensures that the desktop and web applications use the same business logic and central database.

## **8.1 Main API endpoints**

| Module          | Endpoint                    | Function                 |
| --------------- | --------------------------- | ------------------------ |
| Authentication  | `/api/v1/auth/login`        | User login               |
| Users           | `/api/v1/users`             | User management          |
| Organizations   | `/api/v1/organizations`     | Organization management  |
| Companies       | `/api/v1/companies`         | Company operations       |
| Forms           | `/api/v1/forms`             | Form definitions         |
| Fields          | `/api/v1/forms/{id}/fields` | Dynamic field management |
| Attachments     | `/api/v1/attachments`       | Image and file uploads   |
| Maps            | `/api/v1/maps`              | Map dataset management   |
| Import          | `/api/v1/import`            | Data import              |
| Export          | `/api/v1/export`            | Data export              |
| Synchronization | `/api/v1/sync`              | Offline synchronization  |
| Audit           | `/api/v1/audit`             | Activity history         |

All endpoints must enforce organization-level access control and record-level permissions.

The API should also support pagination, filtering, validation errors, and consistent error responses.

# **9. Security and data protection**

The application must implement the following security requirements:

### **9.1 Authentication**

- Secure password hashing.
- Secure session management.
- Token expiration and renewal.
- Protection against brute-force login attempts.
- Optional multi-factor authentication.
- Secure logout.

### **9.2 Data protection**

- HTTPS for server communication.
- Encrypted local database where appropriate.
- Encryption of sensitive local attachments.
- Secure backup storage.
- Protection against unauthorized file access.
- Validation of uploaded files.
- Protection against malicious imported files.

### **9.3 Multi-user data isolation**

Each organization must only access its own data unless explicitly authorized.

The backend must enforce access restrictions even if a user attempts to bypass frontend controls.

### **9.4 Audit history**

The application should record:

- Who created a company.
- Who modified it.
- Which fields changed.
- When changes occurred.
- Who deleted or restored records.
- Who modified form definitions.
- Import and export operations.
- Synchronization events.

# **10. Performance and reliability requirements**

The following are proposed initial engineering targets, to be validated against realistic hardware and datasets.

| Requirement          | Target                                                 |
| -------------------- | ------------------------------------------------------ |
| Application startup  | Under 5 seconds on supported hardware                  |
| Local company search | Under 500 ms for typical queries                       |
| Record saving        | Under 1 second for ordinary records                    |
| Map interaction      | Target 60 FPS on supported hardware                    |
| Marker support       | 10,000+ companies with clustering                      |
| Local database       | 100,000+ company records                               |
| Offline operation    | No server connection required for core local functions |
| Data integrity       | No silent data loss                                    |
| Synchronization      | Automatic retry after connectivity returns             |

Large datasets must use marker clustering, viewport-based loading, and efficient spatial indexes.

Image loading must be asynchronous.

The application should avoid loading all company records and original photographs into memory simultaneously.

# **11. Important technical rules**

These rules should be treated as architectural constraints rather than optional implementation details.

1. Company fields must be dynamically configurable.
2. The company form must not be hardcoded.
3. Form definitions must be stored separately from company records.
4. Fields must have stable unique identifiers.
5. Removing a field must not silently destroy existing company information.
6. All company records must have stable UUIDs.
7. Geographical coordinates must be stored independently of map display projection.
8. The local database must work without an internet connection.
9. Offline changes must be queued for synchronization.
10. Synchronization must prevent duplicate operations.
11. Concurrent changes must be detected and resolved safely.
12. Desktop and web clients must share the same business rules.
13. All import and export operations must support dynamic company fields.
14. Map datasets must be independent of company records.
15. All essential company information must remain accessible after application restart.

# **12. Testing and acceptance plan**

The application should be tested in separate functional groups.

| Test group         | Main tests                                     |
| ------------------ | ---------------------------------------------- |
| Form builder       | Add, remove, rename, reorder, configure fields |
| Company management | Create, edit, delete, duplicate                |
| Map                | Display markers, select, navigate              |
| Navigation         | Zoom, pan, rotate, full-screen                 |
| Coordinates        | Precision and coordinate conversion            |
| Import             | All supported formats, field mapping           |
| Export             | All supported formats and attachments          |
| Offline            | Restart, edit, save without internet           |
| Synchronization    | Upload, download, conflict resolution          |
| Multi-user         | Permissions and concurrent editing             |
| Security           | Access control and data isolation              |
| Performance        | Large datasets and image loading               |

## **12.1 Critical end-to-end acceptance scenarios**

**Scenario A – Creating a completely customized company record**

1. Administrator creates a new field called Company Type.
2. Administrator creates another field called Number of Employees.
3. Administrator adds a photograph field.
4. Administrator saves the form.
5. User opens Add Company.
6. The newly configured fields appear automatically.
7. User completes the form and saves.
8. Company appears on the map.

Expected result: No programming or database schema modification is necessary to introduce these fields.

**Scenario B – Removing a field**

1. Administrator removes a field from the form.
2. Application asks whether to archive or permanently delete it.
3. Administrator chooses archive.
4. New company forms no longer display the field.
5. Previously saved values remain accessible in historical records.

Expected result: No accidental loss of existing company information.

**Scenario C – Two users editing offline**

1. User A disconnects from the internet.
2. User B disconnects from the internet.
3. Both edit the same company.
4. Both reconnect.
5. Application detects conflicting modifications.
6. Application provides a comparison and resolution interface.

Expected result: Neither user's changes are silently discarded.

**Scenario D – Full offline operation**

1. User downloads a geographical map.
2. User imports company records.
3. User disconnects from the internet.
4. User creates new companies.
5. User edits existing companies.
6. User restarts the application.
7. User continues working with the same data.

Expected result: All previously saved data and available maps remain accessible.

# **13. Recommended implementation roadmap**

I recommend developing the application in phases instead of trying to implement all features simultaneously.

1. **Phase 1 – Foundation**

   Highest priority
   - Project structure.
   - Desktop and web application shells.
   - Local SQLite database.
   - Central PostgreSQL database.
   - Authentication.
   - Organization management.
   - Initial offline map display.
2. **Phase 2 – Dynamic forms and companies**
   - Form builder.
   - Add and remove fields.
   - Field types and validation.
   - Form versioning.
   - Company registration.
   - Company editing and deletion.
   - Image and attachment management.
3. **Phase 3 – Map functionality**
   - Company markers.
   - Information popups.
   - Details sidebar.
   - Mouse-wheel zoom.
   - Drag-and-drop panning.
   - Zoom controls.
   - Full-screen mode.
   - Coordinates.
   - Rotation.
   - Scale and compass.
4. **Phase 4 – Data exchange**
   - CSV import/export.
   - Excel import/export.
   - JSON import/export.
   - GeoJSON.
   - KML/KMZ.
   - Attachments and backup.
5. **Phase 5 – Multi-user and synchronization**
   - User roles.
   - Permissions.
   - Offline operation queues.
   - Automatic synchronization.
   - Conflict resolution.
   - Audit history.
6. **Phase 6 – Advanced functionality**
   - Marker clustering.
   - Advanced search.
   - Map layers.
   - Distance measurement.
   - Advanced filtering.
   - Performance optimization.
   - Security testing.

# **14. Additional requirements I recommend including**

There are several decisions that can substantially affect the architecture, especially because your application has dynamic fields and multiple users.

| Additional feature      | Why it matters                                          |
| ----------------------- | ------------------------------------------------------- |
| Custom field types      | Allows future extensions                                |
| Conditional fields      | Show fields depending on previous answers               |
| Repeating sections      | Multiple contacts, branches, or departments per company |
| Field formulas          | Automatic calculations                                  |
| Custom marker styles    | Differentiate company categories                        |
| Advanced search         | Search within custom fields                             |
| Company relationships   | Link branches, subsidiaries, and partners               |
| Audit history           | Track changes and accountability                        |
| Form templates          | Create different types of registration forms            |
| Multiple map datasets   | Support different geographical areas                    |
| Data backup and restore | Protect against data loss                               |

I particularly recommend **conditional fields and repeating sections**.

For example, selecting the company type "Manufacturer" could reveal additional fields such as production capacity, factory size, and machinery.

Likewise, a company could have multiple offices, contacts, or facilities without requiring users to create artificial fields such as Contact 1, Contact 2, and Contact 3.

These capabilities should be considered in the dynamic form architecture from the beginning, even if they are implemented later.

# **15. Final architectural decisions to confirm**

There are four remaining design decisions I would like to settle before converting this specification into implementation-ready development tickets.

**1. Who can configure company forms?**

Each organization has its own form structure.

Only the system administrator can define forms for everyone.

Each user can create their own forms.

Support organization-wide forms and personal forms.

**2. How flexible should custom fields be?**

Basic fields only: text, numbers, dates, selections, images, files.

Basic fields plus conditional fields and repeating sections.

Full form builder, including formulas, relationships, conditional logic, and repeating sections.

**3. How should synchronization work?**

Automatic synchronization whenever internet is available.

Users manually initiate synchronization.

Automatic synchronization with an option for manual synchronization.

**4. What geographical map coverage is required?**

Entire world.

Selected countries.

Selected regions and cities.

User-defined geographical areas.

All of the above.

**Additional requirements (optional)**

Users must be able to create a field and assign it a name, as well as remove any type of input field from the form.\<br>\<br>1. Who can configure company forms? Anyone I designate or grant permissions to\<br>\<br>There should be a settings menu that allows for adding, removing, and modifying these elements.

Confirm decisions and continue

**My main recommendation:** Build the dynamic form engine before the company management module. This is the foundation of your application. If we get the field definitions, form versioning, and dynamic value storage right, you will be able to introduce entirely new company information structures in the future without redesigning the database or rewriting the application.

The next deliverable should be a developer-ready technical specification, broken down into implementation tickets with explicit requirements, dependencies, and acceptance tests.

# **Software Requirements Specification (SRS)**

## **Offline Company Mapping & Management System**

Architecture finalized

Implementation-ready draft

Version 3.0

**Project type:** Cross-platform GIS and company management system\
**Platforms:** Windows, macOS, Linux, Web\
**Operating mode:** Online and offline\
**User model:** Multiple users, organizations, configurable permissions\
**Map coverage:** Worldwide, with support for selected countries, regions, cities, and custom geographical areas\
**Form architecture:** Advanced, fully dynamic form builder

# **1. Finalized architectural decisions**

The following decisions are now considered the baseline for development.

| Area               | Final decision                                      |
| ------------------ | --------------------------------------------------- |
| Desktop            | Tauri + React + TypeScript                          |
| Web                | React + TypeScript PWA                              |
| Map engine         | MapLibre GL JS                                      |
| Central database   | PostgreSQL + PostGIS                                |
| Local database     | SQLite                                              |
| Backend            | Python + FastAPI                                    |
| Map formats        | MBTiles, GeoPackage, PMTiles, GeoJSON, GeoTIFF      |
| Data exchange      | CSV, XLSX, JSON, GeoJSON, KML, KMZ, ZIP             |
| Authentication     | Central authentication with offline device sessions |
| Synchronization    | Automatic and manual                                |
| Form configuration | Organization-specific                               |
| Form permissions   | Assigned to designated users and roles              |
| Dynamic fields     | Advanced form builder                               |
| Field removal      | Any field type can be removed from the active form  |
| Map coverage       | Worldwide and user-defined areas                    |
| Attachments        | Locally stored and centrally synchronized           |
| Backup             | Local and central backup                            |

## **1.1 Essential design principle**

The application must be driven by configuration rather than hardcoded company fields.

This means:

- Users with appropriate permissions can create fields.
- Users can assign any name to a field.
- Users can select the field type.
- Users can modify field properties.
- Users can remove any field type.
- Users can arrange fields into sections.
- Users can create conditional fields.
- Users can create repeating sections.
- Users can configure formulas.
- Users can define relationships between company records.

The company registration form must automatically reflect the current organization-specific form configuration.

**No programming, SQL schema changes, or application redeployment should be necessary when an authorized user adds or removes a field.**

## **1.2 Who can modify the forms?**

Your requirement is interpreted as permission-based authorization.

You designate users who are allowed to manage the form structure.

For example:

| User                       | Form permissions                        |
| -------------------------- | --------------------------------------- |
| System administrator       | Full access                             |
| Organization administrator | Full access within organization         |
| Designated form manager    | Create, edit, remove and publish fields |
| Company editor             | Complete and edit company forms         |
| Viewer                     | View company information only           |

Permissions must be configurable.

A user should not need to be a system administrator to manage forms if you have explicitly granted that user the necessary permissions.

# **2. Final system architecture**

The system will consist of three main applications connected through a common backend.

## **System architecture**

**Desktop client**

Tauri, React, SQLite, local map files

**Web client**

PWA, React, IndexedDB, cached map files

HTTPS / synchronization API

**Central application backend**

FastAPI · Authentication · Permissions · Forms · Companies · Synchronization · Import/export

**PostgreSQL + PostGIS**

Companies, forms, geographical data, users, audit history

**File storage**

Images, documents, map datasets, backups

## **2.1 Desktop application**

The desktop application must:

- Install as a native application.
- Work without internet after initial setup.
- Store company data locally in SQLite.
- Store map datasets locally.
- Store images and documents locally.
- Synchronize with the central server.
- Support automatic and manual synchronization.
- Provide access to local files and directories through controlled native APIs.

## **2.2 Web application**

The web application must:

- Run in supported modern browsers.
- Support installation as a PWA.
- Cache the application interface.
- Store offline company records in IndexedDB.
- Use locally available map datasets.
- Maintain an offline operation queue.
- Synchronize when connectivity returns.

For larger web map datasets, use persistent browser storage and verify available storage quotas. Browser storage is not guaranteed to be permanent, so users must be warned if storage is insufficient.

## **2.3 Shared business logic**

The desktop and web clients must use the same:

- Field definitions.
- Form validation rules.
- Company data models.
- Permissions.
- Import/export specifications.
- Synchronization protocols.

The backend must remain the authority for central data and permissions.

Client-side permissions are for usability, not security enforcement.

# **3. Application settings menu**

New mandatory module

The settings menu must be a central management area where authorized users can add, remove, and modify configurable elements.

[Customizable Menu](https://images.openai.com/static-rsc-4/b324jafpCysVwEWxhR4FLueAdAaXqKkpP04Q3LA4rEaCmlG4QH1hvM6mV9cG2M1WFwghX4TmYaq9Ab-KlGZoENoqWXeNLHXnIEJ3OXVnjugAxIMYDVyXtOeh8X63SAwqkJVl-hn-VgQkIHLZ02nEPGcV2TOcxQD4IJdCKIXpjHU?purpose=inline)

[mobohubb.readme.io](https://mobohubb.readme.io/docs/customizable-menu?utm_source=chatgpt.com)

## **3.1 Settings menu structure**

The settings menu should contain the following sections:

| Section              | Functions                                         |
| -------------------- | ------------------------------------------------- |
| Organization         | Name, details, organization settings              |
| Users                | Add, edit, deactivate, remove users               |
| Roles & Permissions  | Assign and configure permissions                  |
| Company Forms        | Create and manage registration forms              |
| Form Fields          | Add, rename, modify, archive, remove fields       |
| Form Sections        | Add, rename, reorder and remove sections          |
| Field Options        | Manage dropdown and multiple-selection values     |
| Categories           | Manage company categories                         |
| Marker Styles        | Configure marker icons and colors                 |
| Map Settings         | Map sources, projections and default views        |
| Map Datasets         | Download, import, activate and remove maps        |
| Import/Export        | Configure supported formats and defaults          |
| Synchronization      | Automatic sync, manual sync and conflict settings |
| Storage              | Attachments, cache, database and backups          |
| Audit History        | Review changes and administrative actions         |
| Application Settings | Language, display, coordinates and preferences    |

## **3.2 Settings permissions**

Each section must have independent permissions.

For example, a user could have permission to manage form fields but not manage user accounts.

Required permission identifiers:

```
settings.view

settings.organization.manage
settings.users.manage
settings.roles.manage

forms.view
forms.create
forms.edit
forms.publish
forms.delete

fields.create
fields.edit
fields.remove
fields.archive

maps.manage
maps.import
maps.download
maps.delete

data.import
data.export

sync.manage
backup.create
backup.restore

audit.view
```

Permissions should be scoped to an organization.

The application must allow an administrator to designate individual users or groups to receive these permissions.

## **3.3 Settings interface behavior**

Every settings section must provide appropriate operations:

- Add.
- View.
- Edit.
- Save.
- Cancel.
- Remove.
- Restore, where applicable.

Destructive operations must require confirmation.

Changes should be saved transactionally and recorded in the audit history.

For form changes, provide a draft and published state so users can review changes before making them available to other users.

# **4. Advanced dynamic form builder – implementation specification**

This is the most important application module.

## **4.1 Form management**

Each organization must be able to have one or more company forms.

The form manager must support:

- Creating a form.
- Naming a form.
- Editing a form.
- Duplicating a form.
- Publishing a form.
- Creating new form versions.
- Archiving forms.
- Removing forms.
- Assigning form permissions.

Each form must have a unique identifier.

## **4.2 Field creation**

An authorized user must be able to select Add Field.

The application must open a field configuration window.

[Field Types](https://images.openai.com/static-rsc-4/RdierTpKVwdww9-z1nfTK4kKva7pYUyuzgZIFYjOM-qT6LxQL10qH1g-wql5seHcQhfzOw78Asmr-tqdsK4Tz_QMW-JHYms9JeSn1VT4YJjJ20g3AxNWbv5mej7MSEAroZrUtprocmbckWJmqclThOfCvpT58NgOUZrJgO1CYL0?purpose=inline)

[docs.knack.com](https://docs.knack.com/v3/docs/field-types?utm_source=chatgpt.com)

The configuration window must contain:

| Property          | Description                              |
| ----------------- | ---------------------------------------- |
| Field name        | Internal identifier                      |
| Field label       | Name displayed to users                  |
| Field type        | Type of input                            |
| Description       | Explanation of field                     |
| Placeholder       | Example input text                       |
| Default value     | Predefined value                         |
| Required          | Mandatory or optional                    |
| Visible           | Display or hide field                    |
| Editable          | Allow modification                       |
| Searchable        | Include in search                        |
| Filterable        | Include in filters                       |
| Unique            | Require unique value where applicable    |
| Display order     | Position in form                         |
| Section           | Assigned form section                    |
| Validation        | Input validation rules                   |
| Conditional logic | Rules controlling visibility or behavior |

### **Important distinction**

The internal field name and display label must be separate.

Example:

- Internal name: `company_registration_number`
- Display label: `Company Registration Number`

Changing the display label must not break existing stored data.

Internal names must be unique within a form. If a name is changed, the stable field UUID must remain unchanged.

## **4.3 Field removal**

Any input field, regardless of its type, must be removable.

This includes:

- Text fields.
- Number fields.
- Date fields.
- Dropdowns.
- Checkboxes.
- Formula fields.
- Relationship fields.
- Image fields.
- Attachment fields.
- Geographic fields.
- Repeating sections and their child fields.

Removal must be available from both the form builder and the field settings menu.

Recommended removal behavior:

1. User selects Remove Field.
2. Application checks whether the field contains existing data.
3. Application checks whether other fields depend on it.
4. Application displays the consequences.
5. User chooses Archive or Permanently Delete.
6. Application confirms the operation.
7. The form definition is updated.
8. Existing records are handled according to the selected policy.
9. The action is written to audit history.

**Default behavior:** Archive the field, removing it from the active registration form while preserving its historical data.

Permanent deletion must be a separate, explicitly authorized operation.

If another field's formula or conditional logic depends on the field being removed, the application must require those dependencies to be resolved first.

## **4.4 Advanced field types**

The implementation must support these initial field types:

| Type              | Configuration                        |
| ----------------- | ------------------------------------ |
| Text              | Length, pattern, default             |
| Long text         | Maximum length                       |
| Integer           | Minimum, maximum                     |
| Decimal           | Precision, range                     |
| Currency          | Currency code, precision             |
| Date              | Minimum and maximum dates            |
| Time              | Time format                          |
| Date-time         | Timezone behavior                    |
| Boolean           | Default checked state                |
| Single choice     | Configurable options                 |
| Multiple choice   | Configurable options                 |
| Email             | Email validation                     |
| Phone             | Format and country code              |
| URL               | URL validation                       |
| Address           | Address components                   |
| Coordinates       | Latitude and longitude               |
| Image             | File types, size, multiple images    |
| Attachment        | Allowed file types and size          |
| Rating            | Minimum, maximum and increments      |
| Formula           | Expression and output type           |
| Relationship      | Related entity and selection rules   |
| Repeating section | Multiple instances of grouped fields |

Future field types must be implementable as independent components without changing existing records.

## **4.5 Conditional logic**

Users must be able to configure rules such as:

```
IF Company Type = Manufacturer
THEN Show Production Capacity

IF Has Multiple Locations = Yes
THEN Show Branches Section

IF Number of Employees > 100
THEN Show Large Company Classification
```

Supported operators:

- Equals.
- Does not equal.
- Greater than.
- Less than.
- Contains.
- Is empty.
- Is not empty.
- AND.
- OR.
- NOT.

The application must prevent circular dependencies and invalid expressions.

Conditional rules must be evaluated locally, without requiring a server connection.

## **4.6 Repeating sections**

A repeating section allows multiple instances of the same group of fields.

Example: Company contacts.

| Contact name | Phone  | Email              | Position |
| ------------ | ------ | ------------------ | -------- |
| John         | 123456 | john\@example.com  | Director |
| Maria        | 456789 | maria\@example.com | Manager  |

Users must be able to add and remove rows.

The same functionality should support:

- Company branches.
- Departments.
- Contacts.
- Facilities.
- Products.
- Certifications.

## **4.7 Formula fields**

The form builder should support calculated values.

Example:

```
Annual Revenue = Monthly Revenue × 12

Total Employees = Full-Time + Part-Time

Company Age = Current Year - Establishment Year
```

Formula execution must use a restricted expression engine, not arbitrary JavaScript or Python execution.

The formula engine must support validation, type checking, dependency tracking, and safe evaluation.

## **4.8 Form publishing**

Form modifications must initially be saved as drafts.

The user must be able to preview the form before publishing it.

Publishing must:

- Create a new immutable form version.
- Make the version available to authorized users.
- Queue synchronization.
- Preserve historical versions.
- Record who published the form.

Existing company records must retain their original form version reference.

# **5. Data model and database specification**

The system must use two complementary database structures:

- PostgreSQL + PostGIS as the central source of truth.
- SQLite as the local desktop database.
- IndexedDB as the browser's local persistence layer.

The desktop and web clients must use logically equivalent data models.

## **5.1 Database entity relationships**

\#chatgpt-mermaid-\_r_3mc\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,Segoe UI,Helvetica,Apple Color Emoji,Arial,sans-serif,Segoe UI Emoji,Segoe UI Symbol;font-size:16px;fill:rgb(13, 13, 13);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_3mc\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_3mc\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_3mc\_ .error-icon{fill:rgb(243, 243, 243);}#chatgpt-mermaid-\_r_3mc\_ .error-text{fill:rgb(13, 13, 13);stroke:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_3mc\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_3mc\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_3mc\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_3mc\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_3mc\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_3mc\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_3mc\_ .marker{fill:rgb(143, 143, 143);stroke:rgb(143, 143, 143);}#chatgpt-mermaid-\_r_3mc\_ .marker.cross{stroke:rgb(143, 143, 143);}#chatgpt-mermaid-\_r_3mc\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,Segoe UI,Helvetica,Apple Color Emoji,Arial,sans-serif,Segoe UI Emoji,Segoe UI Symbol;font-size:16px;}#chatgpt-mermaid-\_r_3mc\_ p{margin:0;}#chatgpt-mermaid-\_r_3mc\_ .entityBox{fill:rgb(222, 234, 251);stroke:rgb(83, 154, 248);}#chatgpt-mermaid-\_r_3mc\_ .relationshipLabelBox{fill:rgb(243, 243, 243);opacity:0.7;background-color:rgb(243, 243, 243);}#chatgpt-mermaid-\_r_3mc\_ .relationshipLabelBox rect{opacity:0.5;}#chatgpt-mermaid-\_r_3mc\_ .labelBkg{background-color:rgba(243, 243, 243, 0.5);}#chatgpt-mermaid-\_r_3mc\_ .edgeLabel{background-color:rgb(252, 252, 252);}#chatgpt-mermaid-\_r_3mc\_ .edgeLabel .label rect{fill:rgb(252, 252, 252);}#chatgpt-mermaid-\_r_3mc\_ .edgeLabel .label text{fill:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_3mc\_ .edgeLabel .label{fill:rgb(83, 154, 248);font-size:14px;}#chatgpt-mermaid-\_r_3mc\_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,Segoe UI,Helvetica,Apple Color Emoji,Arial,sans-serif,Segoe UI Emoji,Segoe UI Symbol;color:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_3mc\_ .edge-pattern-dashed{stroke-dasharray:8,8;}#chatgpt-mermaid-\_r_3mc\_ .node rect,#chatgpt-mermaid-\_r_3mc\_ .node circle,#chatgpt-mermaid-\_r_3mc\_ .node ellipse,#chatgpt-mermaid-\_r_3mc\_ .node polygon{fill:rgb(222, 234, 251);stroke:rgb(83, 154, 248);stroke-width:1px;}#chatgpt-mermaid-\_r_3mc\_ .relationshipLine{stroke:rgb(143, 143, 143);stroke-width:1px;fill:none;}#chatgpt-mermaid-\_r_3mc\_ .marker{fill:none!important;stroke:rgb(143, 143, 143)!important;stroke-width:1;}#chatgpt-mermaid-\_r_3mc\_ [data-look=neo].labelBkg{background-color:rgba(243, 243, 243, 0.5);}#chatgpt-mermaid-\_r_3mc\_ .node .neo-node{stroke:rgb(83, 154, 248);}#chatgpt-mermaid-\_r_3mc\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_3mc\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_3mc\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_3mc\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_3mc\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_3mc\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_3mc\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_3mc\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_3mc\_ [data-look="neo"].node .neo-line path{stroke:rgb(83, 154, 248);filter:none;}#chatgpt-mermaid-\_r_3mc\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_3mc\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_3mc\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_3mc\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_3mc\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_3mc\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_3mc\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_3mc\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,Segoe UI,Helvetica,Apple Color Emoji,Arial,sans-serif,Segoe UI Emoji,Segoe UI Symbol;}ORGANIZATIONSORGANIZATION_MEMBERSUSERSFORMSFORM_VERSIONSFORM_SECTIONSFORM_FIELDSFIELD_OPTIONSCOMPANIESCOMPANY_FIELD_VALUESATTACHMENTSROLESROLE_PERMISSIONSUSER_ROLESMAP_DATASETSDEVICESSYNC_OPERATIONSAUDIT_LOGScontainsjoinsownsversionscontainscontainsoffersownsstructuresstoresdefinescontainsdefinesgrantsreceivesownsregisterscreatesrecords

## **5.2 Core tables**

The following table definitions constitute the required logical schema.

### **A. Organization and user tables**

| Table                     | Important columns                            |
| ------------------------- | -------------------------------------------- |
| organizations             | id, name, slug, settings, created_at         |
| users                     | id, email, password_hash, status, created_at |
| organization_members      | id, organization_id, user_id, status         |
| roles                     | id, organization_id, name, description       |
| permissions               | id, code, description                        |
| role_permissions          | role_id, permission_id                       |
| user_roles                | user_id, role_id, organization_id            |
| user_permission_overrides | user_id, permission_id, allowed              |

An organization may have multiple users and multiple roles.

Individual permission overrides must be supported, with explicit rules for resolving role and user-level permissions.

### **B. Form tables**

| Table              | Important columns                                                    |
| ------------------ | -------------------------------------------------------------------- |
| forms              | id, organization_id, name, status                                    |
| form_versions      | id, form_id, version_number, schema_json, published_at               |
| form_sections      | id, form_version_id, name, position                                  |
| form_fields        | id, form_version_id, section_id, field_key, label, type, config_json |
| field_options      | id, field_id, value, label, position                                 |
| field_rules        | id, form_version_id, rule_type, expression_json                      |
| field_dependencies | id, source_field_id, dependent_field_id, dependency_type             |

### **C. Company tables**

| Table                    | Important columns                                             |
| ------------------------ | ------------------------------------------------------------- |
| companies                | id, organization_id, form_version_id, name, location, version |
| company_field_values     | id, company_id, field_id, value_json                          |
| company_repeating_values | id, company_id, section_id, row_id, values_json               |
| attachments              | id, company_id, filename, mime_type, storage_path, checksum   |
| company_categories       | id, organization_id, name, style_config                       |

### **D. Map tables**

| Table                | Important columns                                         |
| -------------------- | --------------------------------------------------------- |
| map_datasets         | id, organization_id, name, format, coverage, storage_path |
| map_layers           | id, dataset_id, name, layer_type, style_json              |
| user_map_preferences | id, user_id, organization_id, settings_json               |

### **E. Synchronization and audit tables**

| Table            | Important columns                                                        |
| ---------------- | ------------------------------------------------------------------------ |
| devices          | id, user_id, device_name, last_sync_at                                   |
| sync_operations  | id, device_id, operation_id, entity_type, entity_id, payload             |
| sync_checkpoints | id, device_id, organization_id, cursor                                   |
| record_versions  | id, entity_type, entity_id, version, snapshot                            |
| conflict_records | id, entity_type, entity_id, local_version, server_version, status        |
| audit_logs       | id, organization_id, user_id, action, entity_type, entity_id, created_at |

## **5.3 Dynamic field storage**

Use a hybrid data model.

Stable system-level attributes such as IDs, organization ownership, timestamps, and geographical coordinates should have dedicated database columns.

Custom company attributes should be stored as typed JSON-compatible values associated with stable field IDs.

Example:

```
{
  "company_id": "9e9d2e18-0000-4000-8000-000000000001",
  "form_version_id": "5a3e2d11-0000-4000-8000-000000000001",
  "values": {
    "field-001": "Example Ltd",
    "field-002": "Manufacturing",
    "field-003": 125,
    "field-004": true,
    "field-005": 450000.50,
    "field-006": {
      "latitude": 42.6977,
      "longitude": 23.3219
    }
  }
}
```

Important implementation rules:

- Use UUIDs for stable field identities.
- Never use display labels as database identifiers.
- Validate values against the field type.
- Store dates and timestamps in normalized formats.
- Store monetary amounts using decimal-safe representations.
- Store files separately from the database and reference them by attachment IDs.
- Do not store large images as ordinary JSON values.
- Store coordinates in WGS84 and index spatial locations using PostGIS.

## **5.4 Form version compatibility**

A company record must reference the form version used to create it.

When a form is modified:

- Old records remain associated with their original version.
- New records use the latest published version.
- Existing records can be migrated to newer versions through an explicit migration process.
- Archived fields remain available in historical records.
- Required fields introduced later must not invalidate historical records automatically.

The application must include a version migration preview showing affected records and values before any bulk migration.

# **6. Database migration plan**

Database migrations must be version-controlled and executed through an automated migration framework.

Recommended backend tooling: Alembic for PostgreSQL, with a corresponding SQLite migration strategy.

## **6.1 Migration sequence**

| Migration | Description                                      |
| --------- | ------------------------------------------------ |
| 001       | Create organizations and users                   |
| 002       | Create roles and permissions                     |
| 003       | Create organization membership                   |
| 004       | Create forms and form versions                   |
| 005       | Create form sections and fields                  |
| 006       | Create field options and conditional rules       |
| 007       | Create companies and dynamic values              |
| 008       | Create repeating section storage                 |
| 009       | Create attachments and file metadata             |
| 010       | Enable PostGIS and create spatial indexes        |
| 011       | Create map datasets and map layers               |
| 012       | Create devices and synchronization tables        |
| 013       | Create record versions and conflict management   |
| 014       | Create audit history                             |
| 015       | Create full-text and custom-field search indexes |

## **6.2 Example migration: dynamic fields**

```

CREATE TABLE form_fields (
    id UUID PRIMARY KEY,
    form_version_id UUID NOT NULL
        REFERENCES form_versions(id),
    section_id UUID,
    field_key VARCHAR(150) NOT NULL,
    label VARCHAR(255) NOT NULL,
    field_type VARCHAR(50) NOT NULL,
    config_json JSONB NOT NULL DEFAULT '{}',
    position INTEGER NOT NULL DEFAULT 0,
    is_required BOOLEAN NOT NULL DEFAULT FALSE,
    is_archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (form_version_id, field_key)
);

CREATE INDEX idx_form_fields_version
    ON form_fields(form_version_id);

CREATE TABLE company_field_values (
    id UUID PRIMARY KEY,
    company_id UUID NOT NULL REFERENCES companies(id),
    field_id UUID NOT NULL REFERENCES form_fields(id),
    value_json JSONB,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (company_id, field_id)
);

CREATE INDEX idx_company_field_values_field
    ON company_field_values(field_id);

```

This is an illustrative schema migration. Production migrations must also implement organization-level ownership constraints, archived-field retention, indexes, and transactional safeguards.

## **6.3 Migration requirements**

Every migration must:

1. Have a unique version.
2. Be reversible where practical.
3. Validate existing data before structural changes.
4. Avoid destructive changes without an explicit data migration.
5. Support transactional execution.
6. Be tested against PostgreSQL and supported SQLite versions.
7. Have a documented rollback or recovery procedure.

Use expand-and-contract migrations for schema changes that affect multiple concurrently running clients.

Older desktop and web clients must receive a compatible update path rather than suddenly becoming unable to read synchronized records.

# **7. API contracts**

The backend must expose a versioned REST API.

Base path:

`/api/v1`

All requests must be authenticated except explicitly public authentication endpoints.

All organization-scoped endpoints must verify organization membership and permissions.

## **7.1 Organization and user APIs**

| Method | Endpoint                      | Purpose                       |
| ------ | ----------------------------- | ----------------------------- |
| POST   | `/auth/login`                 | Authenticate user             |
| POST   | `/auth/refresh`               | Refresh session               |
| POST   | `/auth/logout`                | End session                   |
| GET    | `/organizations`              | List accessible organizations |
| GET    | `/organizations/{id}`         | Get organization              |
| POST   | `/organizations`              | Create organization           |
| PATCH  | `/organizations/{id}`         | Modify organization           |
| GET    | `/organizations/{id}/members` | List members                  |
| POST   | `/organizations/{id}/members` | Invite/add member             |
| PATCH  | `/members/{id}`               | Change membership             |
| DELETE | `/members/{id}`               | Remove membership             |

## **7.2 Form APIs**

| Method | Endpoint                    | Purpose                                              |
| ------ | --------------------------- | ---------------------------------------------------- |
| GET    | `/organizations/{id}/forms` | List forms                                           |
| POST   | `/organizations/{id}/forms` | Create form                                          |
| GET    | `/forms/{id}`               | Get form                                             |
| PATCH  | `/forms/{id}`               | Modify draft                                         |
| POST   | `/forms/{id}/versions`      | Create draft version                                 |
| POST   | `/forms/{id}/publish`       | Publish version                                      |
| POST   | `/forms/{id}/archive`       | Archive form                                         |
| DELETE | `/forms/{id}`               | Remove form                                          |
| GET    | `/forms/{id}/fields`        | List fields                                          |
| POST   | `/forms/{id}/fields`        | Add field                                            |
| PATCH  | `/fields/{id}`              | Modify field                                         |
| POST   | `/fields/{id}/archive`      | Remove field from active form                        |
| DELETE | `/fields/{id}`              | Permanently remove field, subject to retention rules |
| POST   | `/forms/{id}/validate`      | Validate form configuration                          |
| GET    | `/forms/{id}/preview`       | Retrieve rendered preview schema                     |

### **Example: Create a new field**

Request:

```
POST /api/v1/forms/{form_id}/fields
Content-Type: application/json
```

```
{
  "field_key": "annual_revenue",
  "label": "Annual Revenue",
  "type": "currency",
  "section_id": "section-uuid",
  "required": false,
  "position": 5,
  "config": {
    "currency": "EUR",
    "precision": 2,
    "minimum": 0
  }
}
```

Expected response:

```
{
  "id": "field-uuid",
  "field_key": "annual_revenue",
  "label": "Annual Revenue",
  "type": "currency",
  "status": "draft"
}
```

### **Example: Remove a field**

Request:

```
POST /api/v1/fields/{field_id}/archive
Content-Type: application/json
```

```
{
  "reason": "No longer required",
  "preserve_historical_values": true
}
```

Expected response:

```
{
  "id": "field-uuid",
  "status": "archived",
  "historical_values_preserved": true
}
```

The API must reject permanent deletion if the field has unresolved dependencies or retention restrictions.

## **7.3 Company APIs**

| Method | Endpoint                    | Purpose             |
| ------ | --------------------------- | ------------------- |
| GET    | `/companies`                | List companies      |
| POST   | `/companies`                | Create company      |
| GET    | `/companies/{id}`           | Retrieve company    |
| PATCH  | `/companies/{id}`           | Modify company      |
| DELETE | `/companies/{id}`           | Soft-delete company |
| POST   | `/companies/{id}/restore`   | Restore company     |
| POST   | `/companies/{id}/duplicate` | Duplicate company   |
| GET    | `/companies/search`         | Search companies    |
| GET    | `/companies/nearby`         | Geographical search |
| POST   | `/companies/bulk`           | Bulk operations     |

### **Example: Create company**

```
{
  "form_version_id": "form-version-uuid",
  "values": {
    "field-001": "Example Company Ltd",
    "field-002": "Manufacturing",
    "field-003": 125
  },
  "location": {
    "latitude": 42.6977,
    "longitude": 23.3219
  }
}
```

The server must validate the form version, field IDs, permissions, values, and geographical coordinates before saving.

## **7.4 Settings APIs**

| Method | Endpoint                       | Purpose                     |
| ------ | ------------------------------ | --------------------------- |
| GET    | `/organizations/{id}/settings` | Retrieve settings           |
| PATCH  | `/organizations/{id}/settings` | Update settings             |
| GET    | `/permissions`                 | List available permissions  |
| GET    | `/roles`                       | List roles                  |
| POST   | `/roles`                       | Create role                 |
| PATCH  | `/roles/{id}`                  | Modify role                 |
| PUT    | `/roles/{id}/permissions`      | Assign permissions          |
| PUT    | `/users/{id}/permissions`      | Assign individual overrides |

## **7.5 Import/export APIs**

| Method | Endpoint                     | Purpose               |
| ------ | ---------------------------- | --------------------- |
| POST   | `/import/analyze`            | Analyze uploaded file |
| POST   | `/import/preview`            | Validate and preview  |
| POST   | `/import/execute`            | Execute import        |
| GET    | `/import/jobs/{id}`          | Import status         |
| POST   | `/export/jobs`               | Create export         |
| GET    | `/export/jobs/{id}`          | Export status         |
| GET    | `/export/jobs/{id}/download` | Download result       |

Large import and export jobs should run asynchronously.

## **7.6 Synchronization APIs**

| Method | Endpoint                       | Purpose                         |
| ------ | ------------------------------ | ------------------------------- |
| POST   | `/sync/push`                   | Upload local operations         |
| GET    | `/sync/pull`                   | Download server changes         |
| POST   | `/sync/ack`                    | Confirm applied operations      |
| GET    | `/sync/status`                 | Retrieve synchronization status |
| GET    | `/sync/conflicts`              | List conflicts                  |
| POST   | `/sync/conflicts/{id}/resolve` | Resolve conflict                |

Use cursor-based synchronization rather than downloading the complete database after every connection.

# **8. Offline synchronization specification**

## **8.1 Local change tracking**

Every local operation must be recorded in a durable operation queue.

Example:

```
{
  "operation_id": "operation-uuid",
  "entity_type": "company",
  "entity_id": "company-uuid",
  "operation": "update",
  "device_id": "device-uuid",
  "base_version": 4,
  "local_version": 5,
  "changed_fields": {
    "field-003": 150
  },
  "created_at": "2026-11-20T13:00:00Z"
}
```

The local queue must survive:

- Application restart.
- Computer restart.
- Temporary connection loss.
- Interrupted synchronization.

## **8.2 Synchronization workflow**

\#chatgpt-mermaid-\_r_3o3\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,Segoe UI,Helvetica,Apple Color Emoji,Arial,sans-serif,Segoe UI Emoji,Segoe UI Symbol;font-size:16px;fill:rgb(13, 13, 13);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_3o3\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_3o3\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_3o3\_ .error-icon{fill:rgb(243, 243, 243);}#chatgpt-mermaid-\_r_3o3\_ .error-text{fill:rgb(13, 13, 13);stroke:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_3o3\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_3o3\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_3o3\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_3o3\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_3o3\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_3o3\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_3o3\_ .marker{fill:rgb(143, 143, 143);stroke:rgb(143, 143, 143);}#chatgpt-mermaid-\_r_3o3\_ .marker.cross{stroke:rgb(143, 143, 143);}#chatgpt-mermaid-\_r_3o3\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,Segoe UI,Helvetica,Apple Color Emoji,Arial,sans-serif,Segoe UI Emoji,Segoe UI Symbol;font-size:16px;}#chatgpt-mermaid-\_r_3o3\_ p{margin:0;}#chatgpt-mermaid-\_r_3o3\_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,Segoe UI,Helvetica,Apple Color Emoji,Arial,sans-serif,Segoe UI Emoji,Segoe UI Symbol;color:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_3o3\_ .cluster-label text{fill:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_3o3\_ .cluster-label span{color:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_3o3\_ .cluster-label span p{background-color:transparent;}#chatgpt-mermaid-\_r_3o3\_ .label text,#chatgpt-mermaid-\_r_3o3\_ span{fill:rgb(13, 13, 13);color:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_3o3\_ .node rect,#chatgpt-mermaid-\_r_3o3\_ .node circle,#chatgpt-mermaid-\_r_3o3\_ .node ellipse,#chatgpt-mermaid-\_r_3o3\_ .node polygon,#chatgpt-mermaid-\_r_3o3\_ .node path{fill:rgb(222, 234, 251);stroke:rgb(83, 154, 248);stroke-width:1px;}#chatgpt-mermaid-\_r_3o3\_ .rough-node .label text,#chatgpt-mermaid-\_r_3o3\_ .node .label text,#chatgpt-mermaid-\_r_3o3\_ .image-shape .label,#chatgpt-mermaid-\_r_3o3\_ .icon-shape .label{text-anchor:middle;}#chatgpt-mermaid-\_r_3o3\_ .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#chatgpt-mermaid-\_r_3o3\_ .rough-node .label,#chatgpt-mermaid-\_r_3o3\_ .node .label,#chatgpt-mermaid-\_r_3o3\_ .image-shape .label,#chatgpt-mermaid-\_r_3o3\_ .icon-shape .label{text-align:center;}#chatgpt-mermaid-\_r_3o3\_ .node.clickable{cursor:pointer;}#chatgpt-mermaid-\_r_3o3\_ .root .anchor path{fill:rgb(143, 143, 143)!important;stroke-width:0;stroke:rgb(143, 143, 143);}#chatgpt-mermaid-\_r_3o3\_ .arrowheadPath{fill:rgb(143, 143, 143);}#chatgpt-mermaid-\_r_3o3\_ .edgePath .path{stroke:rgb(143, 143, 143);stroke-width:1px;}#chatgpt-mermaid-\_r_3o3\_ .flowchart-link{stroke:rgb(143, 143, 143);fill:none;}#chatgpt-mermaid-\_r_3o3\_ .edgeLabel{background-color:rgb(252, 252, 252);text-align:center;}#chatgpt-mermaid-\_r_3o3\_ .edgeLabel p{background-color:rgb(252, 252, 252);}#chatgpt-mermaid-\_r_3o3\_ .edgeLabel rect{opacity:0.5;background-color:rgb(252, 252, 252);fill:rgb(252, 252, 252);}#chatgpt-mermaid-\_r_3o3\_ .labelBkg{background-color:rgba(252, 252, 252, 0.5);}#chatgpt-mermaid-\_r_3o3\_ .cluster rect{fill:rgb(243, 243, 243);stroke:rgba(0, 0, 0, 0.1);stroke-width:1px;}#chatgpt-mermaid-\_r_3o3\_ .cluster text{fill:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_3o3\_ .cluster span{color:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_3o3\_ div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,Segoe UI,Helvetica,Apple Color Emoji,Arial,sans-serif,Segoe UI Emoji,Segoe UI Symbol;font-size:12px;background:rgb(243, 243, 243);border:1px solid rgba(0, 0, 0, 0.1);border-radius:2px;pointer-events:none;z-index:100;}#chatgpt-mermaid-\_r_3o3\_ .flowchartTitleText{text-anchor:middle;font-size:18px;fill:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_3o3\_ rect.text{fill:none;stroke-width:0;}#chatgpt-mermaid-\_r_3o3\_ .icon-shape,#chatgpt-mermaid-\_r_3o3\_ .image-shape{background-color:rgb(252, 252, 252);text-align:center;}#chatgpt-mermaid-\_r_3o3\_ .icon-shape p,#chatgpt-mermaid-\_r_3o3\_ .image-shape p{background-color:rgb(252, 252, 252);padding:2px;}#chatgpt-mermaid-\_r_3o3\_ .icon-shape .label rect,#chatgpt-mermaid-\_r_3o3\_ .image-shape .label rect{opacity:0.5;background-color:rgb(252, 252, 252);fill:rgb(252, 252, 252);}#chatgpt-mermaid-\_r_3o3\_ .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#chatgpt-mermaid-\_r_3o3\_ .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#chatgpt-mermaid-\_r_3o3\_ .node .neo-node{stroke:rgb(83, 154, 248);}#chatgpt-mermaid-\_r_3o3\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_3o3\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_3o3\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_3o3\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_3o3\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_3o3\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_3o3\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_3o3\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_3o3\_ [data-look="neo"].node .neo-line path{stroke:rgb(83, 154, 248);filter:none;}#chatgpt-mermaid-\_r_3o3\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_3o3\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_3o3\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_3o3\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_3o3\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_3o3\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_3o3\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_3o3\_ .node text{font-size:14px;font-weight:600;letter-spacing:normal;fill:rgb(0, 79, 153);}#chatgpt-mermaid-\_r_3o3\_ .edgeLabels text{font-size:13px;font-weight:600;letter-spacing:-0.08px;fill:rgb(0, 79, 153);}#chatgpt-mermaid-\_r_3o3\_ .node tspan[font-weight="normal"],#chatgpt-mermaid-\_r_3o3\_ .edgeLabels tspan[font-weight="normal"]{font-weight:600;}#chatgpt-mermaid-\_r_3o3\_ .edgeLabel .label rect{opacity:1;rx:13px;ry:13px;fill:rgb(245, 250, 255);stroke:rgb(206, 219, 229);stroke-width:1px;}#chatgpt-mermaid-\_r_3o3\_ .node rect,#chatgpt-mermaid-\_r_3o3\_ .node circle,#chatgpt-mermaid-\_r_3o3\_ .node ellipse,#chatgpt-mermaid-\_r_3o3\_ .node polygon,#chatgpt-mermaid-\_r_3o3\_ .node path{fill:rgb(229, 243, 255);stroke:rgba(0, 0, 0, 0.1);stroke-width:1px;}#chatgpt-mermaid-\_r_3o3\_ .node rect{rx:16px;ry:16px;}#chatgpt-mermaid-\_r_3o3\_ .mermaid-decision .label-container{fill:rgb(245, 250, 255);stroke:rgb(206, 219, 229);stroke-dasharray:2px,2px;}#chatgpt-mermaid-\_r_3o3\_ .edgePaths .flowchart-link{stroke:rgb(143, 143, 143);stroke-width:1px;stroke-linecap:round;stroke-linejoin:round;}#chatgpt-mermaid-\_r_3o3\_ .marker{fill:rgb(143, 143, 143);stroke:rgb(143, 143, 143);}#chatgpt-mermaid-\_r_3o3\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,Segoe UI,Helvetica,Apple Color Emoji,Arial,sans-serif,Segoe UI Emoji,Segoe UI Symbol;}User changes dataSave to local databaseAdd operation to sync queueInternet available?Keep operation pendingUpload pending operationsServer accepts changes?Create conflict or errorRecord serveracknowledgementPresent resolution optionsDownload server changesUpdate local databaseUpdate sync checkpointDisplay synchronized statusNoYesNoYes

## **8.3 Automatic synchronization**

Users must be able to enable or disable automatic synchronization.

When enabled, synchronization should occur:

- When internet connectivity returns.
- At configurable intervals.
- When the application starts.
- After significant local operations, subject to batching and network limits.

## **8.4 Manual synchronization**

Provide a Sync Now button.

The button should display:

- Pending uploads.
- Pending downloads.
- Number of conflicts.
- Last successful synchronization.
- Current synchronization status.

Manual synchronization must remain available even if automatic synchronization is enabled.

## **8.5 Conflict resolution**

Use optimistic concurrency control with record versions and base versions.

Resolution rules:

| Situation                 | Expected behavior                               |
| ------------------------- | ----------------------------------------------- |
| Different fields modified | Automatically merge where safe                  |
| Same field modified       | Create conflict                                 |
| Record deleted remotely   | Warn before retaining local edits               |
| Field removed remotely    | Preserve historical values and flag local edits |
| Form version changed      | Validate against compatible form versions       |
| Attachment uploaded twice | Deduplicate using checksum                      |

Never use simple last-write-wins as the default strategy for company data.

# **9. User interface workflows**

## **9.1 Adding a field through Settings**

## **Settings → Form Fields**

**Company Registration Form**

Active

**Company Name**

Text · Required

**Industry**

Dropdown · Optional

**Annual Revenue**

Currency · Optional

&#x20;Add field

Conceptual settings screen. The production interface must support editing, reordering, archiving, and removal.

Workflow:

1. Open Settings.
2. Select Company Forms.
3. Select the desired organization form.
4. Select Add Field.
5. Enter field name and display label.
6. Select field type.
7. Configure properties.
8. Configure validation and conditional logic if needed.
9. Save draft.
10. Preview.
11. Publish.

## **9.2 Removing a field**

1. Open Settings → Company Forms.
2. Select the form.
3. Select the field.
4. Select Remove.
5. Application checks existing data and dependencies.
6. Application displays the consequences.
7. User selects Archive or Permanent Delete.
8. User confirms.
9. Form version is updated.
10. Audit history is recorded.

## **9.3 Registering a company**

1. Open Companies or Map.
2. Select Add Company.
3. Application loads the published form version.
4. User completes dynamically generated fields.
5. User adds repeating entries as needed.
6. User uploads photographs.
7. User chooses geographical coordinates.
8. User saves.
9. Application validates and stores the record.
10. Marker appears immediately.
11. Synchronization is scheduled if required.

## **9.4 Editing company information**

When editing a company, the application must:

- Load its original form version.
- Determine whether a newer published version exists.
- Offer an appropriate migration or update path.
- Preserve existing values.
- Display validation errors next to the relevant fields.
- Save changes locally or centrally depending on connectivity.

An existing company must never silently lose information when its form changes.

# **10. Error handling and validation specifications**

All modules must use a consistent error-handling system.

Errors must be understandable to ordinary users and sufficiently detailed in application logs for developers.

## **10.1 Standard API error format**

All API errors should follow a consistent structure.

```
{
  "error": {
    "code": "FIELD_VALIDATION_FAILED",
    "message": "The company record contains invalid values.",
    "details": [
      {
        "field_id": "field-001",
        "field_name": "company_name",
        "reason": "This field is required."
      }
    ],
    "request_id": "request-uuid"
  }
}
```

## **10.2 Error codes**

| Error code              | Description                      | Expected behavior          |
| ----------------------- | -------------------------------- | -------------------------- |
| AUTH_REQUIRED           | User is not authenticated        | Request login              |
| PERMISSION_DENIED       | Insufficient permissions         | Block operation            |
| FIELD_VALIDATION_FAILED | Invalid field value              | Highlight field            |
| FIELD_NOT_FOUND         | Field does not exist             | Refresh form               |
| FIELD_IN_USE            | Field has dependencies           | Display dependencies       |
| FORM_VERSION_CONFLICT   | Form version mismatch            | Request compatible version |
| DUPLICATE_RECORD        | Possible duplicate company       | Show existing record       |
| INVALID_COORDINATES     | Invalid geographical coordinates | Request correction         |
| FILE_TOO_LARGE          | Attachment exceeds limit         | Explain size limit         |
| UNSUPPORTED_FORMAT      | Unsupported import file          | Explain supported formats  |
| SYNC_CONFLICT           | Conflicting changes              | Open resolution screen     |
| NETWORK_UNAVAILABLE     | Server unreachable               | Queue permitted changes    |
| STORAGE_FULL            | Insufficient local storage       | Warn and offer cleanup     |
| DATABASE_ERROR          | Database operation failed        | Roll back transaction      |
| IMPORT_PARTIAL_FAILURE  | Some records failed              | Display import report      |

## **10.3 Validation requirements**

### **Field validation**

- Required fields cannot be empty.
- Numeric fields must contain valid numbers.
- Integer fields cannot accept decimal values.
- Date values must be valid dates.
- Email values must follow valid syntax.
- URLs must be properly formatted.
- Dropdown values must belong to configured options.
- Coordinates must be within geographical limits.
- Formula expressions must be valid.
- Repeating sections must obey configured minimum and maximum entries.

### **Coordinate validation**

Latitude:

\\[ -90 \leq latitude \leq 90 \\]

Longitude:

\\[ -180 \leq longitude \leq 180 \\]

The system must reject invalid coordinates before saving.

### **File validation**

The system must validate:

- File extension.
- MIME type.
- File size.
- File integrity.
- Checksum.
- Security scanning where available.

Never rely on file extensions alone to determine whether a file is safe.

## **10.4 Transaction and recovery requirements**

If a company contains several values and multiple attachments, saving must be treated as a coordinated operation.

The application must not leave a partially saved company record.

If the operation fails:

- Roll back the database transaction.
- Preserve the user's unsaved form input where possible.
- Report which operation failed.
- Allow retry.
- Avoid creating duplicate attachments or records.

For offline operations, the local database transaction and operation queue insertion must be atomic.

# **11. Import and export implementation specifications**

## **11.1 Import mapping engine**

The import module must support dynamic field mapping.

The user must be able to:

- Match incoming columns to existing fields.
- Create new fields during import.
- Ignore unwanted columns.
- Change data types where conversion is safe.
- Preview converted values.
- Save reusable mapping templates.

Example:

**Import field mapping**

Illustrative configuration

| **Source column** | **Destination field** |
| ----------------- | --------------------- |
| Business Name     | Company Name          |
| Industry Type     | Industry              |
| GPS Latitude      | Latitude              |
| GPS Longitude     | Longitude             |
| Staff Count       | Number of Employees   |

## **11.2 Import processing**

Import jobs should have the following statuses:

- Uploaded.
- Analyzing.
- Awaiting field mapping.
- Validating.
- Ready.
- Processing.
- Completed.
- Completed with errors.
- Failed.
- Cancelled.

Large files must be processed in batches.

The application must report the total number of records, imported records, skipped records, and failed records.

## **11.3 Export processing**

Exports must use the current or explicitly selected form version.

The export module must preserve:

- Field identifiers.
- Field labels.
- Data types.
- Geographical coordinates.
- Relationships where supported.
- Repeating sections.
- Attachment references.
- Form metadata.

GeoJSON must represent companies as Point features.

KML/KMZ must preserve company names, descriptions, coordinates, and supported styles.

CSV and XLSX must support flattening repeating sections into separate worksheets or related tables, rather than silently discarding repeated values.

## **11.4 Full application backup**

A full backup must include:

- Company records.
- All form definitions and versions.
- Archived field definitions.
- Users and organization configuration, subject to security policy.
- Company attachments.
- Relevant map metadata.
- Application settings.
- Synchronization metadata where necessary for recovery.

A backup must be encrypted or protected appropriately.

Restoration must include a validation stage before overwriting any existing data.

# **12. Map management and geographical functionality**

## **12.1 Worldwide coverage**

The application must support:

- Entire-world maps.
- Individual countries.
- Multiple countries.
- Administrative regions.
- Cities.
- Custom geographical boundaries.
- User-imported geographical datasets.

Coverage must be determined by the map datasets installed on the user's device.

The application must not assume that worldwide coverage is available merely because the map engine supports worldwide coordinates.

## **12.2 Map management settings**

Settings → Map Management must support:

- Add map dataset.
- Import map dataset.
- Download map dataset.
- Remove map dataset.
- Enable/disable dataset.
- Rename dataset.
- Change dataset priority.
- View coverage area.
- View zoom-level coverage.
- View storage consumption.

## **12.3 Map rendering requirements**

The map interface must support:

- Mouse-wheel zoom.
- Drag panning.
- Zoom buttons.
- Full-screen.
- Map rotation.
- North arrow.
- Scale indicator.
- Coordinate display.
- Company markers.
- Marker clustering.
- Multiple layers.
- Layer visibility.
- Map style selection.

## **12.4 Geographical search**

The map module should support spatial queries:

- Companies within a radius.
- Companies within a drawn polygon.
- Companies within a selected administrative area.
- Companies within the current viewport.
- Companies near a selected company.

Use PostGIS spatial queries on the server and SQLite spatial extensions or suitable local spatial indexing for desktop offline queries.

## **12.5 Map licensing and offline download limits**

The map download service must maintain source attribution, licensing information, usage restrictions, and download policies.

For worldwide offline coverage, users may need several datasets and substantial storage capacity. The system should provide estimated storage requirements before downloading large areas.

# **13. Development tickets and implementation backlog**

The following is the proposed development backlog.

Each ticket should be tracked independently in the development system, with the listed acceptance criteria used for completion.

Priority 1 – Foundation

## **EPIC A – Project infrastructure**

| ID      | Development ticket                     | Acceptance criteria                          |
| ------- | -------------------------------------- | -------------------------------------------- |
| ARC-001 | Set up React + TypeScript monorepo     | Shared application packages build            |
| ARC-002 | Configure Tauri desktop application    | Installable desktop application              |
| ARC-003 | Configure PWA web application          | Installable web application                  |
| ARC-004 | Implement shared UI components         | Both clients use common components           |
| ARC-005 | Set up FastAPI backend                 | Versioned API operational                    |
| ARC-006 | Configure PostgreSQL + PostGIS         | Spatial database operational                 |
| ARC-007 | Configure SQLite local storage         | Desktop records persist offline              |
| ARC-008 | Configure IndexedDB persistence        | Web records persist offline                  |
| ARC-009 | Set up automated tests and CI          | Tests execute on every change                |
| ARC-010 | Implement database migration framework | Versioned migrations and rollback procedures |

## **EPIC B – Authentication and permissions**

| ID      | Development ticket                  | Acceptance criteria                                             |
| ------- | ----------------------------------- | --------------------------------------------------------------- |
| IAM-001 | Implement authentication            | Users can log in and log out                                    |
| IAM-002 | Implement organizations             | Users can belong to organizations                               |
| IAM-003 | Implement user management           | Authorized users can manage members                             |
| IAM-004 | Implement role management           | Roles can be created and modified                               |
| IAM-005 | Implement permission engine         | Access controlled by permissions                                |
| IAM-006 | Implement user permission overrides | Individual users can receive designated permissions             |
| IAM-007 | Implement audit logging             | Administrative operations are recorded                          |
| IAM-008 | Implement offline session handling  | Valid offline sessions work according to device security policy |

## **EPIC C – Settings**

| ID      | Development ticket                 | Acceptance criteria                 |
| ------- | ---------------------------------- | ----------------------------------- |
| SET-001 | Create settings navigation         | Settings sections accessible        |
| SET-002 | Implement organization settings    | Organization details configurable   |
| SET-003 | Implement user settings            | User configuration manageable       |
| SET-004 | Implement role settings            | Roles and permissions configurable  |
| SET-005 | Implement form settings            | Organization forms manageable       |
| SET-006 | Implement map settings             | Map configuration manageable        |
| SET-007 | Implement storage settings         | Storage status visible              |
| SET-008 | Implement synchronization settings | Automatic/manual modes configurable |
| SET-009 | Implement application preferences  | User preferences persist            |

## **EPIC D – Dynamic form builder**

Critical development priority

| ID      | Development ticket                 | Acceptance criteria                       |
| ------- | ---------------------------------- | ----------------------------------------- |
| FRM-001 | Create form database models        | Forms and versions persist                |
| FRM-002 | Implement form creation            | Authorized users create forms             |
| FRM-003 | Implement field creation           | Users create fields with names            |
| FRM-004 | Implement field renaming           | Labels and internal names managed safely  |
| FRM-005 | Implement field type selector      | All specified types available             |
| FRM-006 | Implement field configuration      | Properties can be configured              |
| FRM-007 | Implement field reordering         | Fields can be rearranged                  |
| FRM-008 | Implement form sections            | Sections can be created and managed       |
| FRM-009 | Implement field removal            | Any input field can be removed            |
| FRM-010 | Implement field archiving          | Historical values retained                |
| FRM-011 | Implement permanent field deletion | Retention and dependencies checked        |
| FRM-012 | Implement field validation         | Configured rules enforced                 |
| FRM-013 | Implement conditional logic        | Visibility and behavior rules work        |
| FRM-014 | Implement repeating sections       | Multiple child records supported          |
| FRM-015 | Implement formula fields           | Safe calculations work                    |
| FRM-016 | Implement relationship fields      | Related records can be selected           |
| FRM-017 | Implement form preview             | Form can be tested before publishing      |
| FRM-018 | Implement form versioning          | Previous versions remain available        |
| FRM-019 | Implement form publishing          | Published versions synchronize            |
| FRM-020 | Implement form permissions         | Only designated users can configure forms |

## **EPIC E – Company management**

| ID      | Development ticket                 | Acceptance criteria                  |
| ------- | ---------------------------------- | ------------------------------------ |
| CMP-001 | Implement company database         | Company records persist              |
| CMP-002 | Generate dynamic registration form | Form generated from configuration    |
| CMP-003 | Implement company creation         | Companies can be registered offline  |
| CMP-004 | Implement company editing          | Existing information can be modified |
| CMP-005 | Implement company deletion         | Soft deletion supported              |
| CMP-006 | Implement company duplication      | New independent record created       |
| CMP-007 | Implement company archiving        | Archived records recoverable         |
| CMP-008 | Implement company search           | Search across configured fields      |
| CMP-009 | Implement company filters          | Custom fields filterable             |
| CMP-010 | Implement attachments              | Images and documents stored          |
| CMP-011 | Implement company categories       | Category management works            |
| CMP-012 | Implement company history          | Changes auditable                    |

Priority 2 – Mapping and data exchange

## **EPIC F – Interactive map**

| ID      | Development ticket                            | Acceptance criteria                      |
| ------- | --------------------------------------------- | ---------------------------------------- |
| MAP-001 | Integrate MapLibre                            | Map renders correctly                    |
| MAP-002 | Implement offline map rendering               | Installed datasets work offline          |
| MAP-003 | Implement company markers                     | Companies displayed at coordinates       |
| MAP-004 | Implement marker selection                    | Marker opens information popup           |
| MAP-005 | Implement company details panel               | Dynamic fields displayed                 |
| MAP-006 | Implement mouse-wheel zoom                    | Smooth zoom                              |
| MAP-007 | Implement map panning                         | Drag navigation                          |
| MAP-008 | Implement zoom controls                       | Zoom buttons functional                  |
| MAP-009 | Implement full-screen                         | Full-screen toggles correctly            |
| MAP-010 | Implement coordinate display                  | Coordinates update dynamically           |
| MAP-011 | Implement map rotation                        | Rotation preserves geographical accuracy |
| MAP-012 | Implement north arrow                         | Compass indicates true north             |
| MAP-013 | Implement scale indicator                     | Scale updates accurately                 |
| MAP-014 | Implement marker clustering                   | Large datasets remain usable             |
| MAP-015 | Implement map layers                          | Layers can be managed                    |
| MAP-016 | Implement geographical search                 | Spatial queries work                     |
| MAP-017 | Implement map selection for company locations | Coordinates assigned by clicking         |
| MAP-018 | Implement map styles                          | Basemaps and styles configurable         |

## **EPIC G – Map data management**

| ID      | Development ticket                    | Acceptance criteria                      |
| ------- | ------------------------------------- | ---------------------------------------- |
| GIO-001 | Implement map dataset registry        | Installed datasets listed                |
| GIO-002 | Implement MBTiles import              | Compatible MBTiles files load            |
| GIO-003 | Implement GeoPackage import           | Supported GeoPackages load               |
| GIO-004 | Implement PMTiles support             | Supported PMTiles render                 |
| GIO-005 | Implement GeoTIFF support             | Supported raster data renders            |
| GIO-006 | Implement online map downloads        | Permitted areas downloadable             |
| GIO-007 | Implement geographical area selection | User-defined coverage supported          |
| GIO-008 | Implement dataset removal             | Data removed safely                      |
| GIO-009 | Implement map metadata                | Coverage and zoom levels displayed       |
| GIO-010 | Implement worldwide map management    | Multiple geographical datasets supported |

## **EPIC H – Import and export**

| ID     | Development ticket                 | Acceptance criteria                       |
| ------ | ---------------------------------- | ----------------------------------------- |
| IO-001 | Implement CSV import               | Fields mapped and validated               |
| IO-002 | Implement XLSX import              | Worksheets supported                      |
| IO-003 | Implement JSON import              | Structured values imported                |
| IO-004 | Implement GeoJSON import           | Point features imported                   |
| IO-005 | Implement KML/KMZ import           | Supported geographical features imported  |
| IO-006 | Implement CSV export               | Dynamic fields exported                   |
| IO-007 | Implement XLSX export              | Structured workbook generated             |
| IO-008 | Implement JSON export              | Structured records preserved              |
| IO-009 | Implement GeoJSON export           | Geographical features generated           |
| IO-010 | Implement KML/KMZ export           | Company markers exported                  |
| IO-011 | Implement field mapping interface  | Source fields mapped                      |
| IO-012 | Implement duplicate detection      | Duplicate handling configurable           |
| IO-013 | Implement import validation report | Errors and skipped records reported       |
| IO-014 | Implement complete backup          | Records, forms, and attachments backed up |
| IO-015 | Implement restore                  | Backup restored safely                    |

Priority 3 – Multi-user synchronization

## **EPIC I – Offline synchronization**

| ID      | Development ticket                   | Acceptance criteria                       |
| ------- | ------------------------------------ | ----------------------------------------- |
| SYN-001 | Implement local operation queue      | Changes persist offline                   |
| SYN-002 | Implement device registration        | Devices uniquely identified               |
| SYN-003 | Implement change tracking            | Changed fields recorded                   |
| SYN-004 | Implement synchronization upload     | Local changes reach server                |
| SYN-005 | Implement synchronization download   | Server changes reach clients              |
| SYN-006 | Implement automatic synchronization  | Sync occurs when connected                |
| SYN-007 | Implement manual synchronization     | Sync Now works                            |
| SYN-008 | Implement operation idempotency      | Repeated operations do not duplicate data |
| SYN-009 | Implement conflict detection         | Concurrent edits identified               |
| SYN-010 | Implement conflict resolution UI     | Users can resolve conflicts               |
| SYN-011 | Implement form synchronization       | Form versions synchronize                 |
| SYN-012 | Implement attachment synchronization | Files synchronize reliably                |
| SYN-013 | Implement synchronization monitoring | Status and errors displayed               |
| SYN-014 | Implement interrupted sync recovery  | Sync resumes safely                       |
| SYN-015 | Implement tombstone handling         | Deletions synchronize correctly           |

## **EPIC J – Quality assurance and deployment**

| ID     | Development ticket       | Acceptance criteria                     |
| ------ | ------------------------ | --------------------------------------- |
| QA-001 | Unit tests               | Business logic tested                   |
| QA-002 | API integration tests    | API operations validated                |
| QA-003 | Database migration tests | Migrations verified                     |
| QA-004 | Offline tests            | Core functionality works disconnected   |
| QA-005 | Synchronization tests    | Concurrent operations verified          |
| QA-006 | Security tests           | Permissions and data isolation verified |
| QA-007 | Performance tests        | Target dataset performance achieved     |
| QA-008 | Desktop packaging        | Supported installers produced           |
| QA-009 | Web deployment           | PWA deployed                            |
| QA-010 | Backup recovery tests    | Backup restoration verified             |
| QA-011 | Cross-platform tests     | Supported desktop platforms verified    |
| QA-012 | User acceptance testing  | Business workflows approved             |

## **13.1 Ticket dependencies**

The recommended implementation dependency order is:

\#chatgpt-mermaid-\_r_3ou\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,Segoe UI,Helvetica,Apple Color Emoji,Arial,sans-serif,Segoe UI Emoji,Segoe UI Symbol;font-size:16px;fill:rgb(13, 13, 13);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_3ou\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_3ou\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_3ou\_ .error-icon{fill:rgb(243, 243, 243);}#chatgpt-mermaid-\_r_3ou\_ .error-text{fill:rgb(13, 13, 13);stroke:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_3ou\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_3ou\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_3ou\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_3ou\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_3ou\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_3ou\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_3ou\_ .marker{fill:rgb(143, 143, 143);stroke:rgb(143, 143, 143);}#chatgpt-mermaid-\_r_3ou\_ .marker.cross{stroke:rgb(143, 143, 143);}#chatgpt-mermaid-\_r_3ou\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,Segoe UI,Helvetica,Apple Color Emoji,Arial,sans-serif,Segoe UI Emoji,Segoe UI Symbol;font-size:16px;}#chatgpt-mermaid-\_r_3ou\_ p{margin:0;}#chatgpt-mermaid-\_r_3ou\_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,Segoe UI,Helvetica,Apple Color Emoji,Arial,sans-serif,Segoe UI Emoji,Segoe UI Symbol;color:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_3ou\_ .cluster-label text{fill:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_3ou\_ .cluster-label span{color:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_3ou\_ .cluster-label span p{background-color:transparent;}#chatgpt-mermaid-\_r_3ou\_ .label text,#chatgpt-mermaid-\_r_3ou\_ span{fill:rgb(13, 13, 13);color:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_3ou\_ .node rect,#chatgpt-mermaid-\_r_3ou\_ .node circle,#chatgpt-mermaid-\_r_3ou\_ .node ellipse,#chatgpt-mermaid-\_r_3ou\_ .node polygon,#chatgpt-mermaid-\_r_3ou\_ .node path{fill:rgb(222, 234, 251);stroke:rgb(83, 154, 248);stroke-width:1px;}#chatgpt-mermaid-\_r_3ou\_ .rough-node .label text,#chatgpt-mermaid-\_r_3ou\_ .node .label text,#chatgpt-mermaid-\_r_3ou\_ .image-shape .label,#chatgpt-mermaid-\_r_3ou\_ .icon-shape .label{text-anchor:middle;}#chatgpt-mermaid-\_r_3ou\_ .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#chatgpt-mermaid-\_r_3ou\_ .rough-node .label,#chatgpt-mermaid-\_r_3ou\_ .node .label,#chatgpt-mermaid-\_r_3ou\_ .image-shape .label,#chatgpt-mermaid-\_r_3ou\_ .icon-shape .label{text-align:center;}#chatgpt-mermaid-\_r_3ou\_ .node.clickable{cursor:pointer;}#chatgpt-mermaid-\_r_3ou\_ .root .anchor path{fill:rgb(143, 143, 143)!important;stroke-width:0;stroke:rgb(143, 143, 143);}#chatgpt-mermaid-\_r_3ou\_ .arrowheadPath{fill:rgb(143, 143, 143);}#chatgpt-mermaid-\_r_3ou\_ .edgePath .path{stroke:rgb(143, 143, 143);stroke-width:1px;}#chatgpt-mermaid-\_r_3ou\_ .flowchart-link{stroke:rgb(143, 143, 143);fill:none;}#chatgpt-mermaid-\_r_3ou\_ .edgeLabel{background-color:rgb(252, 252, 252);text-align:center;}#chatgpt-mermaid-\_r_3ou\_ .edgeLabel p{background-color:rgb(252, 252, 252);}#chatgpt-mermaid-\_r_3ou\_ .edgeLabel rect{opacity:0.5;background-color:rgb(252, 252, 252);fill:rgb(252, 252, 252);}#chatgpt-mermaid-\_r_3ou\_ .labelBkg{background-color:rgba(252, 252, 252, 0.5);}#chatgpt-mermaid-\_r_3ou\_ .cluster rect{fill:rgb(243, 243, 243);stroke:rgba(0, 0, 0, 0.1);stroke-width:1px;}#chatgpt-mermaid-\_r_3ou\_ .cluster text{fill:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_3ou\_ .cluster span{color:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_3ou\_ div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,Segoe UI,Helvetica,Apple Color Emoji,Arial,sans-serif,Segoe UI Emoji,Segoe UI Symbol;font-size:12px;background:rgb(243, 243, 243);border:1px solid rgba(0, 0, 0, 0.1);border-radius:2px;pointer-events:none;z-index:100;}#chatgpt-mermaid-\_r_3ou\_ .flowchartTitleText{text-anchor:middle;font-size:18px;fill:rgb(13, 13, 13);}#chatgpt-mermaid-\_r_3ou\_ rect.text{fill:none;stroke-width:0;}#chatgpt-mermaid-\_r_3ou\_ .icon-shape,#chatgpt-mermaid-\_r_3ou\_ .image-shape{background-color:rgb(252, 252, 252);text-align:center;}#chatgpt-mermaid-\_r_3ou\_ .icon-shape p,#chatgpt-mermaid-\_r_3ou\_ .image-shape p{background-color:rgb(252, 252, 252);padding:2px;}#chatgpt-mermaid-\_r_3ou\_ .icon-shape .label rect,#chatgpt-mermaid-\_r_3ou\_ .image-shape .label rect{opacity:0.5;background-color:rgb(252, 252, 252);fill:rgb(252, 252, 252);}#chatgpt-mermaid-\_r_3ou\_ .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#chatgpt-mermaid-\_r_3ou\_ .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#chatgpt-mermaid-\_r_3ou\_ .node .neo-node{stroke:rgb(83, 154, 248);}#chatgpt-mermaid-\_r_3ou\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_3ou\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_3ou\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_3ou\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_3ou\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_3ou\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_3ou\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_3ou\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_3ou\_ [data-look="neo"].node .neo-line path{stroke:rgb(83, 154, 248);filter:none;}#chatgpt-mermaid-\_r_3ou\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_3ou\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_3ou\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_3ou\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_3ou\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_3ou\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_3ou\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_3ou\_ .node text{font-size:14px;font-weight:600;letter-spacing:normal;fill:rgb(0, 79, 153);}#chatgpt-mermaid-\_r_3ou\_ .edgeLabels text{font-size:13px;font-weight:600;letter-spacing:-0.08px;fill:rgb(0, 79, 153);}#chatgpt-mermaid-\_r_3ou\_ .node tspan[font-weight="normal"],#chatgpt-mermaid-\_r_3ou\_ .edgeLabels tspan[font-weight="normal"]{font-weight:600;}#chatgpt-mermaid-\_r_3ou\_ .edgeLabel .label rect{opacity:1;rx:13px;ry:13px;fill:rgb(245, 250, 255);stroke:rgb(206, 219, 229);stroke-width:1px;}#chatgpt-mermaid-\_r_3ou\_ .node rect,#chatgpt-mermaid-\_r_3ou\_ .node circle,#chatgpt-mermaid-\_r_3ou\_ .node ellipse,#chatgpt-mermaid-\_r_3ou\_ .node polygon,#chatgpt-mermaid-\_r_3ou\_ .node path{fill:rgb(229, 243, 255);stroke:rgba(0, 0, 0, 0.1);stroke-width:1px;}#chatgpt-mermaid-\_r_3ou\_ .node rect{rx:16px;ry:16px;}#chatgpt-mermaid-\_r_3ou\_ .mermaid-decision .label-container{fill:rgb(245, 250, 255);stroke:rgb(206, 219, 229);stroke-dasharray:2px,2px;}#chatgpt-mermaid-\_r_3ou\_ .edgePaths .flowchart-link{stroke:rgb(143, 143, 143);stroke-width:1px;stroke-linecap:round;stroke-linejoin:round;}#chatgpt-mermaid-\_r_3ou\_ .marker{fill:rgb(143, 143, 143);stroke:rgb(143, 143, 143);}#chatgpt-mermaid-\_r_3ou\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,Segoe UI,Helvetica,Apple Color Emoji,Arial,sans-serif,Segoe UI Emoji,Segoe UI Symbol;}Infrastructure and databasesAuthentication andpermissionsSettings moduleDynamic form builderCompany managementInteractive map markersOffline map managementMap navigation and controlsImport and exportOffline synchronizationMulti-user testingProduction release

The dynamic form builder must be completed sufficiently before company registration is implemented. The synchronization engine should begin development early, but its final integration depends on the company and form data models.

# **14. Non-functional requirements and technical quality gates**

These requirements apply to all development tickets.

## **14.1 Performance**

Initial targets:

| Operation                     | Target                                         |
| ----------------------------- | ---------------------------------------------- |
| Application startup           | Under 5 seconds on supported hardware          |
| Local company search          | Under 500 ms for typical searches              |
| Local record save             | Under 1 second                                 |
| Map interactions              | Target 60 FPS                                  |
| Initial map rendering         | Under 3 seconds for a normal installed dataset |
| 10,000 visible-region markers | Responsive with clustering                     |
| Database                      | 100,000+ company records                       |
| Synchronization               | Incremental, not full-database transfers       |

Performance tests must use representative datasets and documented hardware.

## **14.2 Reliability**

- All saved records must survive application restart.
- Local operations must be transactionally persisted.
- Synchronization must be recoverable.
- Database corruption must be detected where possible.
- Failed imports must not leave incomplete records.
- Backups must be restorable.
- Archived data must not be unintentionally destroyed.

## **14.3 Security**

- Enforce permissions on the backend.
- Isolate organizations.
- Encrypt network communication.
- Protect authentication tokens.
- Validate all user-generated input.
- Validate imported files.
- Restrict access to attachments.
- Record privileged actions.
- Protect local databases and backups.
- Apply retention policies.

## **14.4 Accessibility and usability**

- Keyboard navigation.
- Visible focus indicators.
- Clear form validation messages.
- Accessible field labels.
- Resizable map panels.
- Configurable interface language.
- Configurable date, number, and coordinate formats.

# **15. Definition of done**

A development ticket cannot be marked complete merely because its interface has been implemented.

Every ticket must meet the following conditions:

1. Functionality is implemented.
2. Permissions are enforced.
3. Input validation is implemented.
4. Errors are handled.
5. Unit tests are passed.
6. Relevant integration tests are passed.
7. Offline behavior is verified where applicable.
8. Database migrations are included where necessary.
9. API documentation is updated where necessary.
10. User interface behavior is tested.
11. No existing functionality is broken.
12. Documentation is updated.

For critical functionality such as dynamic fields, company registration, and synchronization, acceptance testing must cover both desktop and web clients.

# **16. Deployment and production architecture**

The production system should support both centralized hosting and independent offline clients.

## **16.1 Recommended deployment**

**Central server**

**Application server**

FastAPI · Authentication · REST API · Synchronization

**Database server**

PostgreSQL · PostGIS · Backups

**File storage**

Images · Documents · Map datasets · Export files

**Connected clients**

**Desktop**

Local SQLite and files

**Web**

IndexedDB and cached assets

Clients can continue working locally when the central server is unavailable.

## **16.2 Deployment requirements**

The production environment should include:

- HTTPS certificates.
- Database backups.
- Automated database migrations.
- Application logging.
- Error monitoring.
- Health checks.
- File storage monitoring.
- Database maintenance.
- Synchronization monitoring.
- Backup restoration testing.

Desktop applications should be distributed through signed installers.

The web application should be deployed over HTTPS with a service worker for offline functionality.

# **17. Final acceptance criteria for the entire application**

The application is ready for its first production release when the following end-to-end requirements are satisfied.

**Production acceptance checklist**

0/17 verified

An administrator can create an organization and designate users with specific permissions.

Authorized users can create, rename, configure, reorder, archive and remove any type of form field.

Users can create advanced forms with conditional fields, repeating sections, formulas and relationships.

Company registration forms are generated automatically from published organization-specific definitions.

Users can register, edit, archive and delete companies.

Companies can have multiple photographs, documents and geographical locations where applicable.

Company markers display the correct dynamic company information.

The map supports zooming, panning, rotation, full-screen, coordinates, scale and north arrow.

Users can install, import and manage worldwide or selected geographical map datasets.

The application works offline on desktop and web within the installed or cached data coverage.

Users can import and export all specified formats, including custom fields and attachments.

Multiple users can work with shared company data.

Automatic and manual synchronization both function correctly.

Conflicting changes are detected and can be resolved without silent data loss.

The Settings menu allows authorized users to manage organization configuration, users, roles, forms, fields, maps and synchronization.

Database migrations, backup and restore procedures have been tested.

All critical permissions and organization data-isolation rules are verified.

# **18. Recommended development priorities**

My recommendation is to implement the application in this order:

**First development release**

Foundation

1. Desktop and web infrastructure.
2. Authentication, organizations, and permissions.
3. Settings menu.
4. Advanced dynamic form builder.
5. Company registration and management.
6. Local databases and offline persistence.

   **Second development release**
7. Interactive map and markers.
8. Map data management.
9. Map navigation controls.
10. Company search and filtering.

    **Third development release**
11. Import and export.
12. Synchronization.
13. Conflict resolution.
14. Multi-user testing.
15. Production deployment.

## **19. Three important architectural safeguards**

I would make these mandatory before development begins.

**1. Never make the form structure dependent on physical database columns.**

Users should be able to create and remove any field type through Settings without requiring a software update or database restructuring.

**2. Never permanently delete historical information just because a field has been removed from the active form.**

Archiving should be the normal removal operation. Permanent deletion should be separately authorized, with dependency and retention checks.

**3. Never treat offline synchronization as a simple database upload.**

The system must track individual operations, record versions, device identities, and conflicts. Otherwise, multiple disconnected users can overwrite each other's work.

## **20. Deliverable structure for the development team**

I recommend maintaining the project documentation in the following structure:

```
company-mapping-system/
│
├── 01-project-overview/
│   ├── project-description.md
│   └── architecture.md
│
├── 02-requirements/
│   ├── functional-requirements.md
│   ├── non-functional-requirements.md
│   └── acceptance-criteria.md
│
├── 03-architecture/
│   ├── system-architecture.md
│   ├── database-schema.md
│   ├── synchronization.md
│   ├── security.md
│   └── deployment.md
│
├── 04-database/
│   ├── migrations/
│   ├── data-models/
│   └── seed-data/
│
├── 05-api/
│   ├── authentication.md
│   ├── forms.md
│   ├── companies.md
│   ├── maps.md
│   ├── settings.md
│   └── synchronization.md
│
├── 06-features/
│   ├── dynamic-form-builder.md
│   ├── company-management.md
│   ├── interactive-map.md
│   ├── import-export.md
│   └── user-management.md
│
├── 07-development/
│   ├── epics.md
│   ├── development-tickets.md
│   └── dependencies.md
│
└── 08-testing/
    ├── test-plan.md
    ├── integration-tests.md
    └── user-acceptance-tests.md
```

**Final recommendation:** Treat the advanced form builder, Settings module, and company registration system as one connected foundation. Their database models and permission rules should be designed together, before implementing the map interface. This will avoid having to redesign the application when organizations begin creating their own field structures.

This specification is now suitable as the baseline for creating the development backlog, database migrations, API implementation, and UI development.


---

# SOURCE ANNEX VI-09 — README2.md


**Source file:** `README2.md`  
**Treatment:** Preserved verbatim for traceability. Requirements are subject to the authority and conflict rules in Part VI.1.


# SOFTWARE REQUIREMENTS SPECIFICATION
## Offline-First Company Mapping & Management System

**Document version:** 3.1  
**Status:** Ready for developer review and implementation planning  
**Platforms:** Desktop and Web  
**Primary objective:** Build a professional, multi-user company management system with interactive maps, fully configurable company registration forms, offline capabilities, and automatic and manual synchronization.

---

# 1. PROJECT OVERVIEW

We want to develop a modern application that allows an organization to register, manage, locate, visualize, search, and analyze companies on an interactive map.

The application must be available as both:

1. A desktop application.
2. A web application.

The application must support working with or without an internet connection. Users must be able to add and edit company records offline and synchronize their changes when connectivity becomes available.

The system must be flexible enough to support different organizations, different users, different permission levels, and completely customizable company registration forms.

This must be a scalable, secure, professional application suitable for long-term business use.

# 2. CORE FUNCTIONAL REQUIREMENTS

The application must include the following main modules:

1. Interactive map.
2. Company registration and management.
3. Dynamic company form builder.
4. User and organization management.
5. Roles and permissions.
6. Map layers and geographical datasets.
7. Offline database and storage.
8. Automatic and manual synchronization.
9. Data import and export.
10. Application settings.
11. Audit history.
12. Backup and restoration.

# 3. TECHNICAL ARCHITECTURE

The proposed technology stack is:

| Component | Recommended technology |
|---|---|
| Desktop application | Tauri |
| Web application | React + TypeScript |
| User interface | Shared React components |
| Map engine | MapLibre GL JS |
| Backend | Python + FastAPI |
| Central database | PostgreSQL + PostGIS |
| Desktop local database | SQLite |
| Web offline storage | IndexedDB |
| API | Versioned REST API |
| Offline map formats | MBTiles, GeoPackage, PMTiles |
| Geographical formats | GeoJSON, GeoTIFF |
| Data import/export | CSV, XLSX, JSON, GeoJSON, KML, KMZ |
| File storage | Local storage and centralized object/file storage |

The developer may propose alternatives, but any change to the architecture should be explained and approved before implementation.

The architecture must provide:

- Shared business logic between desktop and web.
- Secure communication with the central backend.
- Local storage and offline functionality.
- Multi-user access.
- Organization-level data separation.
- Reliable synchronization.
- Support for future expansion.

# 4. INTERACTIVE MAP MODULE

The map is one of the most important parts of the application.

## 4.1 Map navigation

The map must support:

- Mouse-wheel zoom.
- Click-and-drag panning.
- Zoom-in and zoom-out buttons.
- Full-screen mode.
- Map rotation.
- North arrow.
- Scale indicator.
- Coordinate display.
- Current location display where supported.
- Reset orientation.
- Return to default map view.

## 4.2 Company markers

Each registered company must appear on the map at its geographical location.

The map must support:

- Individual company markers.
- Custom marker icons.
- Different marker colors.
- Categories and marker styles.
- Marker clustering when many companies are close together.
- Marker selection.
- Marker filtering.
- Marker visibility controls.
- Multiple map layers.

When a user clicks a company marker, a popup or information panel must display:

- Company name.
- Company address.
- Coordinates.
- Company category.
- Registration information.
- All relevant custom form fields.
- Uploaded photographs.
- Attached documents.
- Other available company information.

The information displayed must be based on the actual company record and its associated form configuration.

## 4.3 Map coverage

The system must support geographical data for:

- Worldwide coverage.
- Individual countries.
- Regions.
- Cities.
- Custom geographical areas.

The application must support both online and offline map data.

Offline map availability depends on which geographical datasets have been downloaded or imported. The system must clearly indicate the geographical coverage and zoom levels available offline.

## 4.4 Map layer management

Users with appropriate permissions must be able to:

- Add map layers.
- Remove map layers.
- Rename layers.
- Enable and disable layers.
- Change layer order.
- Import geographical datasets.
- Download supported map datasets.
- View dataset coverage.
- Manage map settings.

# 5. COMPANY MANAGEMENT MODULE

Users must be able to create, view, edit, search, archive, restore, and manage company records.

## 5.1 Company registration

Company registration must use a configurable form.

A company record should support:

- Company name.
- Company address.
- Country.
- Region.
- City.
- Postal code.
- Latitude and longitude.
- Company category.
- Contact information.
- Telephone number.
- Email address.
- Website.
- Description.
- Photographs.
- Documents.
- Additional custom fields.

The system must not restrict the company record to a fixed set of fields.

All additional fields must be configurable through the form builder.

## 5.2 Company location

Users must be able to:

- Select a location directly on the map.
- Enter geographical coordinates.
- Edit the location.
- View the location on the map.
- Search for companies by geographical area.
- Search by radius or map boundaries where supported.

Coordinates must use WGS84.

# 6. DYNAMIC FORM BUILDER

**This is a critical feature and must be implemented as a fully functional form builder, not a fixed registration form.**

Authorized users must be able to design and modify company registration forms without changing the application source code.

## 6.1 Creating fields

A permitted user must be able to:

1. Open the form builder.
2. Add a new field.
3. Give the field a name.
4. Select its field type.
5. Configure its properties.
6. Choose whether it is mandatory or optional.
7. Choose its position in the form.
8. Assign it to a section.
9. Save the form.
10. Preview the form.
11. Publish the form.

## 6.2 Supported field types

The system must support:

- Short text.
- Long text.
- Integer.
- Decimal number.
- Currency.
- Date.
- Time.
- Date and time.
- Yes/No.
- Checkbox.
- Single-choice dropdown.
- Multiple-choice dropdown.
- Email.
- Telephone.
- Website URL.
- Address.
- Geographical coordinates.
- Image upload.
- File attachment.
- Rating.
- Formula/calculated field.
- Relationship field.
- Repeating section.

The architecture should allow additional field types to be introduced in the future.

## 6.3 Field configuration

Users must be able to configure:

- Field name.
- Display label.
- Description.
- Placeholder.
- Default value.
- Required/optional status.
- Validation rules.
- Minimum and maximum values.
- Dropdown options.
- Visibility.
- Editability.
- Searchability.
- Filterability.
- Position and order.
- Associated section.
- Conditional visibility.

## 6.4 Editing and removing fields

Users with the appropriate permissions must be able to:

- Rename fields.
- Change field labels.
- Change field configuration.
- Reorder fields.
- Move fields between sections.
- Add fields.
- Archive fields.
- Remove fields from active forms.

The system must allow users to remove any type of input field.

**Important data protection requirement:** Removing a field from a form must not automatically destroy historical company information.

The default action should archive the field and preserve its historical values.

Permanent deletion must be a separate, explicitly authorized action. Before permanent deletion, the system must check whether the field is referenced by company records, formulas, reports, filters, or other dependencies.

## 6.5 Advanced form capabilities

The form builder must also support:

- Conditional fields.
- Conditional sections.
- Repeating sections.
- Formula fields.
- Relationships between records.
- Field validation.
- Multiple form versions.
- Draft forms.
- Form preview.
- Publishing.

Examples of repeating sections:

- Company branches.
- Employees.
- Departments.
- Facilities.
- Products.
- Certifications.
- Contacts.

## 6.6 Form versioning

Publishing a form must create an immutable version.

Existing company records must retain the form version under which they were created.

Changes to the form must not silently corrupt existing company records.

The system should provide a controlled method for migrating older company records to newer form versions.

# 7. SETTINGS MODULE

The application must include a comprehensive Settings menu.

Users with the appropriate permissions must be able to manage:

- Organization settings.
- Users.
- Roles.
- Permissions.
- Company forms.
- Form fields.
- Form sections.
- Field options.
- Company categories.
- Marker styles.
- Map settings.
- Map datasets.
- Import settings.
- Export settings.
- Synchronization settings.
- Storage settings.
- Backups.
- Audit history.
- Application settings.

Settings must be organized clearly and be easy to navigate.

# 8. USER MANAGEMENT AND PERMISSIONS

The application must support multiple users and organizations.

Permissions must be configurable.

The system must not assume that only a system administrator can configure forms.

An organization must be able to designate any user or role to manage forms and fields by granting the appropriate permissions.

Example permissions:

- `settings.view`
- `settings.organization.manage`
- `settings.users.manage`
- `settings.roles.manage`
- `forms.view`
- `forms.create`
- `forms.edit`
- `forms.publish`
- `forms.delete`
- `fields.create`
- `fields.edit`
- `fields.remove`
- `fields.archive`
- `maps.manage`
- `maps.import`
- `maps.download`
- `data.import`
- `data.export`
- `sync.manage`
- `backup.create`
- `backup.restore`
- `audit.view`

The system must support:

- Role-based permissions.
- Individual user permissions.
- Organization-specific permissions.
- Permission overrides where authorized.
- Backend enforcement of all permissions.

Hiding a button in the user interface is not sufficient security. The backend must independently verify permissions.

# 9. OFFLINE FUNCTIONALITY

Offline operation is a fundamental requirement.

The application must continue to support its essential business functions without an internet connection.

Users must be able to:

- Open the application.
- Access previously synchronized company records.
- View available offline maps.
- Search locally stored companies.
- Create company records.
- Edit company records.
- Add photographs and attachments.
- Change company locations.
- Use locally available forms.
- Save changes locally.

When the internet connection returns, changes must be synchronized.

The desktop application must use SQLite for local structured data.

The web application must use IndexedDB for local structured data and offline application support.

The system must clearly communicate whether the user is online or offline.

# 10. AUTOMATIC AND MANUAL SYNCHRONIZATION

Both synchronization methods are required.

## 10.1 Automatic synchronization

The application should synchronize:

- When connectivity returns.
- When the application starts and a connection is available.
- At configured intervals.
- After relevant changes where appropriate.

## 10.2 Manual synchronization

The user must have a clearly visible **Sync Now** action.

The application must display:

- Synchronization status.
- Last successful synchronization.
- Pending changes.
- Upload progress.
- Download progress.
- Failed operations.
- Conflict notifications.

## 10.3 Conflict handling

The system must not simply overwrite newer information using last-write-wins logic.

It must support:

- Version tracking.
- Conflict detection.
- Safe merging of changes to different fields.
- Conflict resolution for simultaneous changes to the same field.
- Notifications about remotely deleted records.
- Preservation of historical data.
- Attachment integrity checks.

The system must retain enough information to recover from failed synchronization.

# 11. DATABASE ARCHITECTURE

The central database should use PostgreSQL with PostGIS.

Recommended main tables:

**Organization and access management**
- organizations
- users
- organization_members
- roles
- permissions
- role_permissions
- user_roles
- user_permission_overrides

**Forms**
- forms
- form_versions
- form_sections
- form_fields
- field_options
- field_rules
- field_dependencies

**Company data**
- companies
- company_field_values
- company_repeating_values
- company_categories
- attachments

**Maps**
- map_datasets
- map_layers
- user_map_preferences

**Synchronization**
- devices
- sync_operations
- sync_checkpoints
- record_versions
- conflict_records

**Administration**
- audit_logs

Custom field values should be stored using a flexible JSON-compatible data model keyed by stable field identifiers. They should not require creating a new physical database column every time a user adds a form field.

The database must support spatial indexes and efficient geographical queries.

# 12. API ARCHITECTURE

The backend should expose a versioned REST API.

Base path:

`/api/v1`

Main API groups:

**Authentication**
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`

**Organizations**
- `GET /organizations`
- `POST /organizations`
- `GET /organizations/{id}`
- `PATCH /organizations/{id}`

**Forms**
- `GET /organizations/{id}/forms`
- `POST /organizations/{id}/forms`
- `GET /forms/{id}`
- `PATCH /forms/{id}`
- `POST /forms/{id}/versions`
- `POST /forms/{id}/publish`
- `POST /forms/{id}/validate`
- `GET /forms/{id}/preview`

**Fields**
- `GET /forms/{id}/fields`
- `POST /forms/{id}/fields`
- `PATCH /fields/{id}`
- `POST /fields/{id}/archive`
- `DELETE /fields/{id}`

Permanent deletion must perform dependency and retention checks.

**Companies**
- `GET /companies`
- `POST /companies`
- `GET /companies/{id}`
- `PATCH /companies/{id}`
- `DELETE /companies/{id}`
- `POST /companies/{id}/restore`
- `GET /companies/search`
- `GET /companies/nearby`

**Import and export**
- `POST /import/analyze`
- `POST /import/preview`
- `POST /import/execute`
- `GET /import/jobs/{id}`
- `POST /export/jobs`
- `GET /export/jobs/{id}`
- `GET /export/jobs/{id}/download`

**Synchronization**
- `POST /sync/push`
- `GET /sync/pull`
- `POST /sync/ack`
- `GET /sync/status`
- `GET /sync/conflicts`
- `POST /sync/conflicts/{id}/resolve`

The developer must produce complete OpenAPI documentation, request and response schemas, validation rules, and error definitions before final API implementation.

# 13. DATA IMPORT AND EXPORT

The application must support:

- CSV.
- Excel/XLSX.
- JSON.
- GeoJSON.
- KML.
- KMZ.
- ZIP packages containing supported data.

Import functionality must include:

- File analysis.
- Column mapping.
- Field matching.
- Field creation where permitted.
- Data validation.
- Preview before import.
- Duplicate detection.
- Import progress.
- Error reporting.
- Partial-failure reporting.
- Import history.

Export functionality must support:

- Exporting selected companies.
- Exporting all authorized company records.
- Exporting selected fields.
- Exporting geographical data.
- Exporting attachments where appropriate.
- Preserving data relationships as far as the format allows.

The system must also support full backups and restoration.

# 14. SECURITY AND DATA PROTECTION

The system must implement:

- Secure authentication.
- Secure session handling.
- Organization-level data separation.
- Permission checks on the backend.
- Encrypted network communication.
- Secure local storage where appropriate.
- Protected attachments.
- Audit logging.
- Backup protection.
- Input validation.
- File type and size validation.
- Protection against unauthorized data access.

All important administrative actions must be recorded in the audit history.

Examples include:

- Creating or deleting users.
- Changing permissions.
- Publishing forms.
- Removing fields.
- Importing records.
- Exporting records.
- Changing map configurations.
- Restoring backups.

# 15. ERROR HANDLING

The application must provide understandable error messages.

Important error conditions include:

- Unauthorized access.
- Insufficient permissions.
- Invalid field values.
- Missing required fields.
- Duplicate company records.
- Invalid coordinates.
- Unsupported file formats.
- Files exceeding size limits.
- Insufficient storage.
- Network unavailability.
- Synchronization conflicts.
- Database failures.

If a save operation fails, the application must preserve the user's unsaved information whenever possible.

The system must avoid silently discarding user data.

# 16. PERFORMANCE AND QUALITY REQUIREMENTS

Initial performance targets:

| Operation | Target |
|---|---|
| Desktop startup | Under 5 seconds |
| Typical local search | Under 500 ms |
| Local record save | Under 1 second |
| Map interaction | Target 60 FPS |
| Map marker handling | 10,000+ visible-region markers with clustering |
| Database capacity | 100,000+ company records as an initial target |

These are engineering targets, not guarantees independent of hardware, map complexity, and data volume.

The application must be tested for:

- Offline operation.
- Multiple simultaneous users.
- Large company datasets.
- Large map datasets.
- Synchronization failures.
- Conflict resolution.
- Database recovery.
- Permission enforcement.
- Form version compatibility.
- Import/export accuracy.

# 17. DEVELOPMENT PHASES

The project should be developed in clearly defined phases.

**Phase 1 – Foundation**
- Project architecture.
- Desktop and web application foundations.
- Backend.
- Database.
- Authentication.
- Organization structure.
- Basic permissions.

**Phase 2 – Company management**
- Company registration.
- Company editing.
- Company search.
- Location selection.
- Company details.

**Phase 3 – Dynamic form builder**
- Create fields.
- Edit fields.
- Rename fields.
- Remove/archive fields.
- Configure field types.
- Configure sections.
- Validation.
- Conditional logic.
- Repeating sections.
- Form versioning.

This phase is critical and must receive sufficient development and testing time.

**Phase 4 – Interactive mapping**
- Map engine.
- Markers.
- Clustering.
- Map controls.
- Layers.
- Geographical searches.
- Offline map support.

**Phase 5 – Offline functionality**
- Local database.
- Local company records.
- Offline forms.
- Offline attachments.
- Local map data.

**Phase 6 – Synchronization**
- Automatic synchronization.
- Manual synchronization.
- Conflict detection.
- Conflict resolution.
- Synchronization monitoring.

**Phase 7 – Import/export and administration**
- Import tools.
- Export tools.
- Settings.
- User management.
- Audit logs.
- Backups.

**Phase 8 – Testing and release**
- Desktop packaging.
- Web deployment.
- Security testing.
- Performance testing.
- Offline testing.
- User acceptance testing.
- Documentation.
- Production release.

# 18. REQUIRED DEVELOPER DELIVERABLES

The developer must provide:

1. Complete source code.
2. Desktop application.
3. Web application.
4. Backend source code.
5. Database schema.
6. Database migrations.
7. API documentation.
8. Form builder.
9. Interactive map functionality.
10. Offline functionality.
11. Automatic and manual synchronization.
12. Import/export functionality.
13. User and permission management.
14. Installation and deployment instructions.
15. Backup and restoration procedures.
16. Automated tests.
17. User documentation.
18. Technical documentation.

The source code and project documentation must be maintained in a version-controlled repository.

The application must be delivered in a maintainable condition so that another qualified developer can continue working on it.

# 19. ACCEPTANCE CRITERIA

The application will be considered ready for acceptance only when the following requirements have been demonstrated:

- [ ] Desktop application works.
- [ ] Web application works.
- [ ] Multiple users can use the system.
- [ ] Organizations can manage their own data.
- [ ] Users can be assigned configurable permissions.
- [ ] Authorized users can create new form fields.
- [ ] Authorized users can name and configure fields.
- [ ] All specified field types work.
- [ ] Users can edit, rename, reorder, archive, and remove fields.
- [ ] Historical values are preserved when fields are archived.
- [ ] Form versioning works.
- [ ] Companies can be registered and edited.
- [ ] Company photographs and attachments work.
- [ ] Company markers appear at the correct locations.
- [ ] Marker information displays the company details.
- [ ] Map zoom, pan, rotation, full-screen, scale, and north arrow work.
- [ ] Map layers can be managed.
- [ ] Online map data works.
- [ ] Downloaded or imported offline map data works.
- [ ] Company records can be created and edited offline.
- [ ] Automatic synchronization works.
- [ ] Manual synchronization works.
- [ ] Synchronization conflicts are detected and handled.
- [ ] Import and export work.
- [ ] Settings are manageable by authorized users.
- [ ] Audit history works.
- [ ] Backups and restoration work.
- [ ] Security and organization-level data separation have been tested.

Each acceptance criterion must be demonstrated through an actual working feature, not merely a screenshot or a design mockup.

# 20. FINAL INSTRUCTIONS TO THE DEVELOPER

Please treat this document as the baseline specification for the project.

Before beginning implementation:

1. Review all requirements.
2. Identify any technical uncertainties.
3. Propose the final architecture.
4. Prepare the database design.
5. Prepare the API specification.
6. Break the project into development milestones.
7. Estimate the time and cost of each milestone.
8. Identify technical risks, particularly around offline synchronization, form versioning, and map data.
9. Obtain approval for any significant changes to the requirements.

Do not simplify or omit important requirements without discussing them first.

In particular, the dynamic form builder, offline operation, synchronization, and company mapping functionality are essential parts of the project.

---

# MESSAGE TO THE DEVELOPER

I want this project to become a high-quality, reliable, and professional application that people can genuinely depend on in their everyday work.

I believe it has great potential, and I am looking forward to seeing what you can create.

Please approach it not simply as a programming assignment, but as an opportunity to build something valuable, flexible, and impressive. Pay attention to the details, think about the experience of the people who will use it, and aim for clean, maintainable code and a strong technical foundation.

I understand that a project of this scope takes planning, creativity, and careful execution. I would much rather have each feature implemented properly and tested thoroughly than have something rushed that needs to be rebuilt later.

Please take ownership of the work, bring your ideas and technical expertise to the project, and do not hesitate to suggest improvements that could make the final product better.

**I trust your abilities and look forward to seeing you do your very best work. Let's build something excellent together!**

**The goal is not just to make the application work. The goal is to make it work exceptionally well.**


---

# SOURCE ANNEX VI-10 — README(1).md


**Source file:** `README(1).md`  
**Treatment:** Preserved verbatim for traceability. Requirements are subject to the authority and conflict rules in Part VI.1.


# COMPANY MAPPING & MANAGEMENT SYSTEM
## Developer handoff package

**Package status:** Consolidated baseline for developer review  
**Source documents:** `README.md` (SRS v3.1) and `README 1.md` (detailed technical SRS, including draft v3.0 and backlog)  
**Purpose:** Establish one navigable, traceable starting point for estimation, architecture validation, implementation planning and acceptance.

### How to use this package
1. Read `01_PROJECT_BRIEF/PROJECT_BRIEF.md` first.
2. Treat `02_REQUIREMENTS/CONSOLIDATED_SRS.md` as the consolidated functional baseline.
3. Review `03_ARCHITECTURE/ARCHITECTURE_BASELINE.md` and resolve the decisions listed in `07_DECISIONS_AND_RISKS/OPEN_DECISIONS.md` before committing to implementation.
4. Use `04_FEATURE_SPECS/FEATURE_CATALOGUE.md` to understand module scope and dependencies.
5. Import or recreate the work items in `05_DEVELOPMENT_BACKLOG/EPICS_AND_TICKETS.md` in the developer's project tracker.
6. Use `06_QA_ACCEPTANCE/ACCEPTANCE_AND_TEST_PLAN.md` for demonstrations and sign-off.

### Document authority and change control
- This package consolidates the two supplied source documents; it does not replace the need for a developer's detailed design.
- Where the source documents agree, the requirement is consolidated.
- Where the sources differ or leave a decision open, it is explicitly flagged rather than silently resolved.
- Any material deviation must be recorded as a change request with impact on scope, cost, schedule, security, offline capability and acceptance.
- The developer must not mark a feature complete based only on a screenshot or mock-up.

### Project at a glance
A cross-platform desktop and web GIS/company-management system with dynamic organization-specific forms, offline data and maps, multiple users, role-based permissions, import/export, and resilient synchronization.

### Package map
| Folder | Contents |
|---|---|
| `01_PROJECT_BRIEF` | Purpose, outcomes, scope and delivery principles |
| `02_REQUIREMENTS` | Consolidated software requirements |
| `03_ARCHITECTURE` | Proposed stack, system boundaries, data and sync principles |
| `04_FEATURE_SPECS` | Module-by-module functional catalogue |
| `05_DEVELOPMENT_BACKLOG` | Epics, ticket identifiers and suggested sequencing |
| `06_QA_ACCEPTANCE` | Definition of done, test scenarios and release acceptance |
| `07_DECISIONS_AND_RISKS` | Unresolved choices, risks and developer questions |
| `source_reference` | Original uploaded files, retained unchanged |

---

# FILE 8 OF 8: `README-2.md`

# GeoCorp GIS — Organized Project Handoff

**Package purpose:** A structured, traceable documentation package for project-owner review, developer estimation, implementation planning, testing, demonstrations and final acceptance.

## Start here

1. Read `01_CORE_SPECIFICATION/MASTER_SPECIFICATION.md`. This is the primary consolidated product and acceptance baseline.
2. Read `02_PROJECT_AND_ARCHITECTURE/PROJECT_BRIEF.md` for the product purpose, scope and delivery principles.
3. Review `02_PROJECT_AND_ARCHITECTURE/ARCHITECTURE_BASELINE.md` and `03_DELIVERY_AND_QA/OPEN_DECISIONS.md` before fixing architecture, cost or schedule.
4. Use `02_PROJECT_AND_ARCHITECTURE/FEATURE_CATALOGUE.md` to understand module boundaries and dependencies.
5. Use `03_DELIVERY_AND_QA/EPICS_AND_TICKETS.md` to structure the development backlog.
6. Use `03_DELIVERY_AND_QA/ACCEPTANCE_AND_TEST_PLAN.md` for ticket completion and release acceptance.
7. Consult `04_REFERENCE_CATALOGUES/` for the developer-reported technical baseline and detailed interface controls.
8. Consult `05_ORIGINAL_SOURCE_FILES/` whenever a requirement's original wording, context or history needs to be checked.

## Document authority and interpretation

- The **Master Specification** is the primary consolidated statement of the requested product scope and acceptance expectations.
- The **Project Brief, Architecture Baseline, Consolidated SRS, Feature Catalogue, Backlog, Acceptance Plan and Open Decisions** are supporting planning documents. They are retained as separate navigation aids and should be kept aligned with the master.
- `DEVELOPER_REPORTED_BASELINE.md` records the developer-provided architecture, feature and implementation-status claims. These are claims to verify, not independent test evidence or automatic acceptance.
- `INTERFACE_BUTTONS_AND_INPUT_CONTROLS.md` retains the detailed global button and input-control inventory. Controls must be contextual, permission-aware and functional; this inventory does not mean every control belongs on every screen.
- Original uploaded files are retained unchanged in `05_ORIGINAL_SOURCE_FILES/`.

## Important reconciliation rules

1. **Do not reduce scope based on implementation status.** Reported “implemented” features still require acceptance evidence.
2. **Do not silently choose between conflicting technology proposals.** The materials include MapLibre and Leaflet proposals, and distinguish the target PostgreSQL/PostGIS architecture from the SQLite sandbox implementation. The master retains the developer-reported current Leaflet direction and allows a justified, documented MapLibre proposal. Final decisions must be recorded and approved.
3. **Keep field-type scope visible.** The source materials contain differing inventories, including a 20-type reported builder, a broader set of required types, and additional types such as Color in a detailed draft. The release-by-release field matrix remains an explicit decision.
4. **Keep offline map coverage honest.** Worldwide coordinate support does not mean worldwide offline map tiles are preinstalled. Offline availability depends on legally obtained and installed datasets and their coverage/zoom ranges.
5. **Keep unresolved product decisions unresolved until approved.** In particular: one versus multiple company locations, form multiplicity, release field types, supported browsers/OS versions, languages, offline identity policy, file limits, map providers/licensing, conflict authority and scale assumptions.
6. **Trace implementation to tests.** A feature is complete only when its agreed behaviour, authorization, validation, persistence, error handling, relevant offline behaviour, tests and evidence are demonstrated.

## Suggested change-control workflow

For every proposed change:
- Identify the affected master-specification section and requirement.
- Describe the requested change and its reason.
- Identify scope, security, offline, data-integrity, cost, schedule and acceptance impacts.
- Record the decision owner and approval.
- Update the master and affected supporting documents together.
- Add or update backlog tickets and acceptance tests.

## Package contents

| Folder | Purpose |
|---|---|
| `01_CORE_SPECIFICATION` | Primary complete product specification |
| `02_PROJECT_AND_ARCHITECTURE` | Product brief, SRS, architecture and module catalogue |
| `03_DELIVERY_AND_QA` | Development backlog, acceptance plan and open decisions |
| `04_REFERENCE_CATALOGUES` | Developer-reported baseline and detailed UI control inventory |
| `05_ORIGINAL_SOURCE_FILES` | All 15 uploaded files preserved unchanged |

## Versioning note

This package is an organized consolidation of the supplied materials, not a claim that the application is complete or independently tested. Assign a formal document version, owner, approval date and change log when the project owner and developer approve this baseline.

---

