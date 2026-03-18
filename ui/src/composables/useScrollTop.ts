/**
 * 回到顶部 Composable
 */
import { ref } from 'vue'

export function useScrollTop() {
    const showScrollTop = ref(false)

    function handleScroll(e: Event) {
        const target = e.target as HTMLElement
        showScrollTop.value = target.scrollTop > 300
    }

    function scrollToTop(el: HTMLElement | null) {
        el?.scrollTo({ top: 0, behavior: 'smooth' })
    }

    return { showScrollTop, handleScroll, scrollToTop }
}
