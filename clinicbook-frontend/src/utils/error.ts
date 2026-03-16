export const getErrorMessage = (err: any): string => {
    if (typeof err === 'string') return err
    
    // Axios error check
    if (err?.response?.data) {
        const data = err.response.data
        
        // Backend'den gelen direkt mesaj
        if (typeof data.message === 'string') return data.message
        if (typeof data.error === 'string') return data.error
        
        // Zod validation (flattened) errors
        if (data.message && typeof data.message === 'object') {
            const fieldErrors = data.message.fieldErrors
            if (fieldErrors) {
                const firstField = Object.keys(fieldErrors)[0]
                if (firstField && fieldErrors[firstField].length > 0) {
                    return fieldErrors[firstField][0]
                }
            }
            const formErrors = data.message.formErrors
            if (formErrors && formErrors.length > 0) {
                return formErrors[0]
            }
        }

        return 'Bir hata oluştu'
    }

    if (err instanceof Error) {
        if (err.message.includes('status code')) {
            return 'Sunucuyla iletişim kurulurken bir hata oluştu'
        }
        return err.message
    }
    
    return 'Beklenmedik bir hata oluştu'
}