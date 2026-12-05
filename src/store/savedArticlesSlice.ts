import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import {
    getSavedArticles,
    removeSavedArticle,
    toggleSavedArticle,
    type PersonalArticle,
} from '../services/personalStorage'
import { logoutUser, readSavedUser, setUser } from './authSlice'

type SavedArticleInput = {
    sourceUrl: string
    title: string
    description: string
}

interface SavedArticlesState {
    items: PersonalArticle[]
}

const savedUser = readSavedUser()

const initialState: SavedArticlesState = {
    items: savedUser ? getSavedArticles(savedUser.id) : [],
}

const savedArticlesSlice = createSlice({
    name: 'savedArticles',
    initialState,
    reducers: {
        toggleSave(
            state,
            action: PayloadAction<{ userId: number; article: SavedArticleInput }>,
        ) {
            const { userId, article } = action.payload
            toggleSavedArticle(userId, article)
            state.items = getSavedArticles(userId)
        },
        removeSaved(
            state,
            action: PayloadAction<{ userId: number; sourceUrl: string }>,
        ) {
            const { userId, sourceUrl } = action.payload
            removeSavedArticle(userId, sourceUrl)
            state.items = getSavedArticles(userId)
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(setUser, (state, action) => {
                state.items = getSavedArticles(action.payload.id)
            })
            .addCase(logoutUser, (state) => {
                state.items = []
            })
    },
})

export const { toggleSave, removeSaved } = savedArticlesSlice.actions
export default savedArticlesSlice.reducer