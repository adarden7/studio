# **App Name**: Worship Insights Dashboard

## Core Features:

- Channel List Management: Allow users to input and save a list of 2-5 YouTube Channel IDs to their Firestore user profile.
- Secure YouTube Data Fetch: Utilize a Firebase Cloud Function to securely call the YouTube Data API to retrieve the titles and descriptions of the last 10 videos from each channel.
- AI-Powered Content Analysis: Employ the Gemini API (via a secure Cloud Function) to analyze video titles and descriptions and extract key custom metrics, like number of songs, thematic keyword, and hymn/song list. LLM will use a tool to search video descriptions and the open internet, to produce a list of Key Songs
- Service Composition Comparison: Display a bar chart comparing the average estimated number of songs per service across all monitored churches. Show a pie chart for the primary analyzed channel showing the distribution of song style classification (Traditional, Contemporary, Hybrid).
- Content Deep Dive Table: Present a sortable data table listing the last 10 services of all channels, including Channel Name, Service Title, Thematic Consistency, and Estimated Number of Songs.
- Engagement vs. Theme Chart: Generate a stacked bar chart displaying total comment count versus total view count for the last 10 videos of each channel, grouped by their thematic consistency keyword.
- Channel Update Form: Include a clear 'Update Channels' input form that allows the user to easily modify the list of channels being compared. The list of channels are saved in Firestore.

## Style Guidelines:

- Primary color: Deep indigo (#3F51B5) to convey trust and serenity.
- Background color: Dark gray (#212121) for a modern dark mode interface.
- Accent color: Teal (#009688) for highlighting interactive elements and key data points.
- Body and headline font: 'Inter', a sans-serif font providing a clean, modern, and readable experience.
- Note: currently only Google Fonts are supported.
- Use consistent, minimalist icons from a library like Material Design Icons to represent different data categories and actions.
- Employ a responsive, grid-based layout to ensure adaptability across various screen sizes and devices.
- Incorporate subtle, non-distracting animations to enhance user experience, such as loading spinners or transition effects.